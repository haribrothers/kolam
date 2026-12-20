import { expect, type Page, test } from "@playwright/test";
import { controls } from "../../../packages/ui/src/ripple-lines/controls";
import { controlsByMode } from "../../../packages/ui/src/ripple-lines/looks";
import {
  rippleLinesHomes,
  rippleLinesPresets,
} from "../../../packages/ui/src/ripple-lines/presets";
import { apart, lightness, patches, settled } from "./support/patches";
import { openAlone, testShaderStyles } from "./support/shader-styles";

testShaderStyles({
  story: "US-MOT-28",
  item: "ripple-lines",
  component: "RippleLines",
  mark: "data-lines",
  prop: "mode",
  homes: rippleLinesHomes,
  presets: rippleLinesPresets,
  controls,
  controlsByStyle: controlsByMode,
  sparse: true,
  // How they answer the pointer and how fast their colours move.
  unseen: ["grain", "bounce", "returnTime", "bendStrength", "lean", "colorSpeed"],
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const share = (values: number[], is: (value: number) => boolean) =>
  values.filter(is).length / Math.max(1, values.length);
const still = "entrance=false&speed=0&quietZone=off&grain=0&glow=0";
const open = (page: Page, query: string) => openAlone(page, "ripple-lines", `${still}&${query}`);

test.describe("US-MOT-28 ripple-lines: what each mode shows", () => {
  test.use({ colorScheme: "dark" });

  test("swell: hairlines to every corner, and a broad band of almost white light", async ({
    page,
  }) => {
    const field = await open(page, "mode=swell");
    const light = lightness(await patches(field, 48, 24));
    // In each corner, lines and the gaps between them can be told apart.
    const [wide, high] = [240, 120];
    const fine = lightness(await patches(field, wide, high));
    for (const [left, top] of [
      [0, 0],
      [200, 0],
      [0, 100],
      [200, 100],
    ] as const) {
      const corner = fine.filter((_, i) => {
        const [x, y] = [i % wide, Math.floor(i / wide)];
        return x >= left && x < left + 40 && y >= top && y < top + 20;
      });
      expect(Math.max(...corner) - Math.min(...corner), `${left}, ${top}`).toBeGreaterThan(10);
    }
    // The band takes a part of the box, and is far brighter than what lies beside it.
    const top = Math.max(...light);
    expect(top).toBeGreaterThan(130);
    const band = share(light, (value) => value > top * 0.5);
    expect(band).toBeGreaterThan(0.08);
    expect(band).toBeLessThan(0.5);
  });

  test("swell: the band drifts through the lines", async ({ page }) => {
    const field = await openAlone(page, "ripple-lines", "mode=swell&entrance=false&quietZone=off");
    const first = await patches(field);
    await expect
      .poll(async () => apart(first, await patches(field)), { timeout: 15_000 })
      .toBeGreaterThan(4);
  });

  test("thread-curtain: even, upright hairlines about 10 px apart", async ({ page }) => {
    const field = await open(page, "preset=thread-curtain&waveHeight=0");
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    const wide = Math.round(box.width);
    const high = Math.round(box.height);
    const light = lightness(await patches(field, wide, high));
    const row = (y: number) => light.slice(y * wide, (y + 1) * wide);
    const middle = row(Math.round(high / 2));
    const ground = Math.min(...middle);
    const tops = middle.flatMap((value, x) =>
      value > ground + 12 && value >= (middle[x - 1] ?? 0) && value > (middle[x + 1] ?? 0)
        ? [x]
        : [],
    );
    const gaps = tops.slice(1).map((x, i) => x - (tops[i] ?? 0));
    expect(tops.length).toBeGreaterThan(wide / 16);
    expect(mean(gaps)).toBeGreaterThan(6);
    expect(mean(gaps)).toBeLessThan(15);
    // Upright: a column is as light a little further down.
    const below = row(Math.round(high / 2) + 6);
    const [on, off] = [tops.map((x) => below[x] ?? 0), tops.map((x) => below[x + 4] ?? 0)];
    expect(mean(on)).toBeGreaterThan(mean(off) + 5);
  });

  test("thread-curtain: a moving pointer gathers the threads into a bright fold", async ({
    page,
  }) => {
    const field = await open(page, "preset=thread-curtain");
    const before = lightness(await settled(field));
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5, { steps: 12 });
    const more = lightness(await patches(field)).map((value, i) => value - (before[i] ?? 0));
    expect(Math.max(...more)).toBeGreaterThan(8);
    // The far side still hangs as it did.
    expect(Math.abs(mean(more.filter((_, i) => i % 24 >= 21)))).toBeLessThan(4);
  });

  test("float: glowing ribbons from edge to edge, with more than half of the box empty", async ({
    page,
  }) => {
    const light = lightness(await patches(await open(page, "mode=float"), 96, 48));
    const ground = Math.min(...light);
    expect(share(light, (value) => value < ground + 5)).toBeGreaterThan(0.5);
    for (const side of [0, 95])
      expect(Math.max(...light.filter((_, i) => i % 96 === side))).toBeGreaterThan(ground + 8);
    expect(Math.max(...light)).toBeGreaterThan(120);
  });

  test("float: the lines part round the pointer, or are pulled in", async ({ page }) => {
    const seen: number[][][] = [];
    for (const strength of [1, -1]) {
      const field = await open(page, `mode=float&bendStrength=${strength}&lean=0`);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 });
      seen.push(await settled(field));
    }
    expect(apart(seen[0] ?? [], seen[1] ?? [])).toBeGreaterThan(1);
  });
});
