import { readFile } from "node:fs/promises";
import { expect, type Frame, type Locator, type Page } from "@playwright/test";
import { passes } from "./page-clock";

/** Reads what a background draws, as a small grid of colours, for its browser tests. */

/** An item on the stage of its playground. */
export const onStage = (root: Page | Frame, name: string) =>
  root.getByTestId("playground-stage").locator(`[data-slot="${name}"]`);

/**
 * Waits until a background draws, or shows its still version. Its canvas is on the page, empty and
 * at a canvas's own 300 px, before its code has come, and out of the page while it gets ready.
 */
export const drawing = (background: Locator) =>
  expect(async () => {
    const ready = await background.evaluate((root) => {
      const canvas = root.querySelector("canvas");
      if (!canvas) return root.querySelector("[data-fallback]") !== null;
      return canvas.checkVisibility() && canvas.width !== 300;
    });
    expect(ready).toBe(true);
  }).toPass({ timeout: 60_000, intervals: [50, 100, 200] });

/** Its picture in patches, 24 × 12 unless told, as red, green and blue from 0 to 255. */
export async function patches(background: Locator, across = 24, down = 12): Promise<number[][]> {
  const shot = await background.screenshot({
    animations: "allow",
    scale: "css",
    // The stage counts its frames in a corner of its own.
    style: "[data-testid=frame-rate]{visibility:hidden!important}",
  });
  return background.evaluate(
    async (_, { base64, across, down }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const pen = new OffscreenCanvas(across, down).getContext("2d");
      if (!pen) return [];
      pen.imageSmoothingQuality = "high";
      pen.drawImage(image, 0, 0, across, down);
      const { data } = pen.getImageData(0, 0, across, down);
      return Array.from({ length: across * down }, (__, i) => [...data.slice(i * 4, i * 4 + 3)]);
    },
    { base64: shot.toString("base64"), across, down },
  );
}

/** How light each patch is, 0 to 255. */
export const lightness = (picture: readonly number[][]) =>
  picture.map(([r = 0, g = 0, b = 0]) => 0.3 * r + 0.6 * g + 0.1 * b);

/** How far apart two pictures are: the mean difference of their channels. */
export const apart = (one: readonly number[][], other: readonly number[][]) =>
  one.reduce(
    (sum, rgb, i) =>
      sum + rgb.reduce((all, value, c) => all + Math.abs(value - (other[i]?.[c] ?? 0)), 0) / 3,
    0,
  ) / Math.max(1, one.length);

/** The same over the patches that either picture lights, for one that leaves most of its box empty. */
export const apartWhereLit = (one: readonly number[][], other: readonly number[][]) => {
  const [ground = []] = one;
  const lit = (rgb: readonly number[] = []) =>
    rgb.some((value, c) => Math.abs(value - (ground[c] ?? 0)) > 8);
  const places = one.map((_, i) => i).filter((i) => lit(one[i]) || lit(other[i]));
  const only = (picture: readonly number[][]) => places.map((i) => picture[i] ?? []);
  return apart(only(one), only(other));
};

/** Waits until a background that does not move by itself has come in, and returns its picture. */
export async function settled(background: Locator): Promise<number[][]> {
  let last = await patches(background);
  await expect(async () => {
    await passes(background.page(), 400);
    const next = await patches(background);
    const moved = apart(last, next);
    last = next;
    expect(moved).toBeLessThan(0.05);
  }).toPass({ timeout: 60_000, intervals: [0] });
  return last;
}

/** Frames a second over five seconds, and the longest task in ms, on a processor slowed 4×. */
export async function speedOf(page: Page, background: Locator) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const speed = await page.evaluate(async () => {
    let longest = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration);
    });
    observer.observe({ type: "longtask" });
    const frame = () => new Promise<number>((done) => requestAnimationFrame(done));
    const start = await frame();
    let now = start;
    let frames = 0;
    while (now - start < 5_000) {
      now = await frame();
      frames++;
    }
    observer.disconnect();
    return { fps: (frames * 1000) / (now - start), longest };
  });
  // A background drawn in plain CSS has no canvas.
  const size = await background.evaluate((root) => {
    const canvas = root.querySelector("canvas");
    return canvas ? `${canvas.width} by ${canvas.height}` : "no canvas";
  });
  return { ...speed, size };
}

/** Downloads the stage's moment as a picture, and returns its name and how light it is, in patches. */
export async function downloaded(page: Page) {
  await page.getByTestId("background-download").click();
  const dialog = page.getByRole("dialog", { name: "Download background" });
  await dialog.getByRole("radio", { name: "JPG", exact: true }).click();
  const saved = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download", exact: true }).click();
  const download = await saved;
  const bytes = await readFile(await download.path());
  const light = await page.evaluate(async (base64) => {
    const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([data], { type: "image/jpeg" }));
    const pen = new OffscreenCanvas(24, 12).getContext("2d");
    if (!pen) return [];
    pen.drawImage(image, 0, 0, 24, 12);
    const { data: px } = pen.getImageData(0, 0, 24, 12);
    return Array.from({ length: 24 * 12 }, (_, i) => px[i * 4 + 1] ?? 0);
  }, bytes.toString("base64"));
  return { name: download.suggestedFilename(), light };
}

/**
 * Reads a background's canvas after every frame it draws for `ms`, on black, and returns when each
 * was and how light its patches are, as WCAG measures it, from 0 to 1. For what is over too soon
 * for `patches`. It goes on until it has read enough frames: on a busy computer there are fewer of
 * them, and the background moves by no more than a tenth of a second in each.
 */
export const everyFrame = (background: Locator, ms: number, across = 24, down = 12) =>
  background.locator("canvas").evaluate(
    (canvas: HTMLCanvasElement, { ms, across, down }) =>
      new Promise<{ at: number; light: number[] }[]>((done) => {
        const pen = new OffscreenCanvas(across, down).getContext("2d", {
          willReadFrequently: true,
        });
        const list: { at: number; light: number[] }[] = [];
        const start = performance.now();
        const channel = (value = 0) =>
          value <= 10 ? value / 3294 : ((value / 255 + 0.055) / 1.055) ** 2.4;
        const look = () => {
          const at = performance.now();
          if (pen) {
            pen.fillStyle = "black";
            pen.fillRect(0, 0, across, down);
            pen.imageSmoothingQuality = "high";
            pen.drawImage(canvas, 0, 0, across, down);
            const { data } = pen.getImageData(0, 0, across, down);
            const light = Array.from(
              { length: across * down },
              (_, i) =>
                0.2126 * channel(data[i * 4]) +
                0.7152 * channel(data[i * 4 + 1]) +
                0.0722 * channel(data[i * 4 + 2]),
            );
            list.push({ at, light });
          }
          if (at - start < ms || list.length < 80) requestAnimationFrame(look);
          else done(list);
        };
        requestAnimationFrame(look);
      }),
    { ms, across, down },
  );

/**
 * How far the light of the whole box, and of any one patch, moves in a twentieth of a second at
 * most, as a share of full light.
 */
export const jumps = (frames: readonly { at: number; light: number[] }[]) => {
  const mean = (light: number[]) => light.reduce((sum, value) => sum + value, 0) / light.length;
  let [most, patch] = [0, 0];
  for (const [i, { at, light }] of frames.entries()) {
    let before = i;
    while (before > 0 && at - (frames[before]?.at ?? 0) < 50) before--;
    const from = frames[before] ?? { at, light };
    const gap = Math.max(1, (at - from.at) / 50);
    most = Math.max(most, Math.abs(mean(light) - mean(from.light)) / gap);
    for (const [place, value] of light.entries())
      patch = Math.max(patch, Math.abs(value - (from.light[place] ?? value)) / gap);
  }
  return { most, patch };
};
