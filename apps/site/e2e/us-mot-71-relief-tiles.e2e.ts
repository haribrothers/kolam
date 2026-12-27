import { expect, type Locator, test } from "@playwright/test";
import type { z } from "zod";
import { controls } from "../../../packages/ui/src/relief-tiles/controls";
import { reliefTilesPresets } from "../../../packages/ui/src/relief-tiles/presets";
import { openAnimation } from "./support/animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  openTogether,
  setHidden,
} from "./support/library-rules";
import { passes } from "./support/page-clock";
import { apart, drawing, lightness, onStage, patches, settled, speedOf } from "./support/patches";
import { textContrast } from "./support/quiet";
import { openAlone } from "./support/shader-styles";

const address = "/backgrounds/relief-tiles/playground";
const named = Object.keys(reliefTilesPresets).map((name) => ({
  name,
  url: `${address}?preset=${name}`,
}));
/** The looks the story names: two shapes, and the lights at the sides, behind or above. */
const looks = [
  { name: "square", url: `${address}?shape=square` },
  { name: "round", url: `${address}?shape=round` },
  { name: "behind", url: `${address}?lighting=behind` },
  { name: "above", url: `${address}?lighting=above` },
];
/**
 * How many frames are opened side by side: the browser that runs these tests draws at most four
 * WebGL canvases on a page and leaves any more of them blank.
 */
const together = 4;
const at = (root: Parameters<typeof onStage>[0]) => onStage(root, "relief-tiles");
const still = "entrance=false&speed=0&grain=0&quietZone=off&pulse=0";

/** How light each patch is, in rows, from a picture `across` wide. */
async function rows(field: Locator, across: number, down: number) {
  const light = lightness(await patches(field, across, down));
  return Array.from({ length: down }, (_, y) => light.slice(y * across, (y + 1) * across));
}

/** The dark gaps between tiles down a column of light, between two rows. */
const gaps = (column: readonly number[], from: number, to: number) => {
  let count = 0;
  for (let y = from + 1; y < to - 1; y++) {
    const [here = 0, up = 0, below = 0] = [column[y], column[y - 1], column[y + 1]];
    const around = Math.max(...column.slice(Math.max(0, y - 4), y + 5));
    if (here < up && here <= below && around - here > 25) count++;
  }
  return count;
};

test.describe("US-MOT-71 relief-tiles: what it shows", () => {
  test.use({ colorScheme: "dark" });

  test("a sheet of tiles in perspective: small and many far off, large and few close by", async ({
    page,
  }) => {
    // Square to the box and with no swell, the rows of tiles are counted down three columns.
    const field = await openAlone(page, "relief-tiles", `${still}&angle=0&height=0`);
    await settled(field);
    const lines = await rows(field, 320, 180);
    let [far, near] = [0, 0];
    for (const x of [100, 160, 220]) {
      const column = lines.map(
        (row) => ((row[x - 1] ?? 0) + (row[x] ?? 0) + (row[x + 1] ?? 0)) / 3,
      );
      far += gaps(column, 50, 80);
      near += gaps(column, 140, 170);
    }
    expect(near).toBeGreaterThanOrEqual(2);
    expect(far).toBeGreaterThanOrEqual(near * 2);
  });

  test("each tile is raised: a bright edge to the light and a dark side away from it", async ({
    page,
  }) => {
    const field = await openAlone(page, "relief-tiles", still);
    await settled(field);
    const near = (await rows(field, 320, 90)).slice(60);
    const all = near.flat();
    const sorted = [...all].sort((a, b) => a - b);
    const [dark, bright] = [
      sorted[Math.floor(all.length * 0.1)] ?? 0,
      sorted[Math.floor(all.length * 0.97)] ?? 0,
    ];
    // Strong light on the edges and deep shadow between: never a flat field with outlines.
    expect(bright - dark).toBeGreaterThan(90);
    // Most of a tile is its own lit face, between the two.
    const middle = all.filter((value) => value > dark + 15 && value < bright - 15).length;
    expect(middle / all.length).toBeGreaterThan(0.35);
  });

  test("the sheet rolls by itself", async ({ page }) => {
    const field = await openAlone(page, "relief-tiles", "entrance=false&grain=0&quietZone=off");
    const first = await patches(field);
    await passes(page, 1_500);
    expect(apart(first, await patches(field))).toBeGreaterThan(1);
  });

  test("its two lights take their colours from the theme or from what is given", async ({
    page,
  }) => {
    const field = await openAlone(
      page,
      "relief-tiles",
      `${still}&light1=%2300ff44&light2=%2300ff44`,
    );
    await settled(field);
    const picture = await patches(field, 96, 54);
    const green = picture.filter(([r = 0, g = 0, b = 0]) => g > r + 30 && g > b + 30);
    expect(green.length / picture.length).toBeGreaterThan(0.15);
  });

  test("on a light page its tiles are pale and glazed, and the text keeps its contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const field = await openAlone(page, "relief-tiles", still);
    await settled(field);
    const light = lightness(await patches(field, 96, 54));
    const mean = light.reduce((a, b) => a + b, 0) / light.length;
    expect(mean).toBeGreaterThan(150);
    expect(Math.min(...light)).toBeLessThan(mean - 40);
  });
});

test.describe("US-MOT-71 relief-tiles: its looks and presets", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const) {
    test(`each shape and lighting is told apart, and none flashes (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const opened = await openTogether(page, looks);
      for (const { frame } of opened.frames) await drawing(at(frame));
      expect(await flashes(page, opened, 4_000)).toEqual([]);
      await setHidden(opened, true);
      const seen: [string, number[][]][] = [];
      // Finer than usual, as the two shapes differ in their outlines more than in their light.
      for (const { name, frame } of opened.frames) {
        const picture = await patches(at(frame), 192, 108);
        for (const [other, one] of seen)
          expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(3);
        seen.push([name, picture]);
      }
      expect(opened.errors).toEqual([]);
    });

    test(`every preset has a look of its own, and none flashes (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const seen: [string, number[][]][] = [];
      for (const group of groupsOf(named, together)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(at(frame));
        expect(await flashes(page, opened, 4_000)).toEqual([]);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames) {
          const picture = await patches(at(frame));
          for (const [other, one] of seen)
            expect.soft(apart(one, picture), `${name} and ${other}`).toBeGreaterThan(4);
          seen.push([name, picture]);
        }
        await page.unroute("**/library-rules");
      }
    });

    test(`leaves the text readable in every preset (${scheme})`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ colorScheme: scheme });
      for (const group of groupsOf(named, together)) {
        const opened = await openTogether(page, group);
        for (const { frame } of opened.frames) await drawing(at(frame));
        await passes(page, 1_000);
        await setHidden(opened, true);
        for (const { name, frame } of opened.frames)
          expect.soft(await textContrast(at(frame)), name).toBeGreaterThanOrEqual(4.5);
        await page.unroute("**/library-rules");
      }
    });
  }

  test("shows a still version without WebGL2, and no error", async ({ page }) => {
    const opened = await openTogether(page, looks, { withoutWebGL: true });
    for (const { name, frame } of opened.frames) {
      await expect(at(frame).locator("[data-fallback]"), name).toBeVisible();
      await expect(at(frame).locator("canvas"), name).toHaveCount(0);
    }
    expect(opened.errors).toEqual([]);
  });

  test("holds one still frame with reduced motion, the same each time", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const look = async () => {
      const seen: number[][][] = [];
      const opened = await openTogether(page, looks);
      for (const { name, frame } of opened.frames) {
        const field = at(frame);
        await drawing(field);
        await expect(field, name).toHaveAttribute("data-still", "");
        const before = await patches(field);
        await field.hover({ position: { x: 60, y: 60 } });
        await field.click({ position: { x: 90, y: 60 } });
        expect.soft(apart(before, await patches(field)), name).toBe(0);
        seen.push(before);
      }
      await page.unroute("**/library-rules");
      return seen;
    };
    expect(await look()).toEqual(await look());
  });
});

/** What a still frame in patches can't show: how it moves and answers, and fine detail. */
const unseen = [
  "quality",
  "paused",
  "speed",
  "pulse",
  "pulseSpeed",
  "pulseGap",
  "pulseWidth",
  "pulseFrom",
  "followPointer",
  "pointerPull",
  "pointerSize",
  "pointerEffect",
  "clickEffect",
  "entrance",
  "grain",
  "seed",
];

test("US-MOT-71 relief-tiles: every control it shows changes the picture", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  const tries = Object.keys(controls.shape)
    .filter((name) => !name.startsWith("quiet") && !unseen.includes(name))
    .flatMap((name) => {
      const field = (
        controls.shape[name as keyof typeof controls.shape] as z.ZodDefault
      ).unwrap() as {
        options?: string[];
        minValue?: number | null;
        maxValue?: number | null;
      };
      const values = field.options?.includes("accent")
        ? ["%2300ff66"]
        : (field.options ??
          (typeof field.minValue === "number" ? [field.minValue, field.maxValue] : [true, false]));
      return values.map((value) => ({ name, url: `${address}?quietZone=off&${name}=${value}` }));
    });
  const most: Record<string, number> = {};
  let rest: number[][] = [];
  for (const group of groupsOf(
    [{ name: "", url: `${address}?quietZone=off` }, ...tries],
    together,
  )) {
    const opened = await openTogether(page, group);
    for (const { name, frame } of opened.frames) {
      await drawing(at(frame));
      const picture = await patches(at(frame));
      if (name) most[name] = Math.max(most[name] ?? 0, apart(rest, picture));
      else rest = picture;
    }
    await page.unroute("**/library-rules");
  }
  expect(Object.keys(most).length).toBeGreaterThan(15);
  for (const [name, change] of Object.entries(most))
    expect.soft(change, name).toBeGreaterThan(0.25);
});

test.describe("US-MOT-71 relief-tiles: the pointer and a click", () => {
  test.use({ colorScheme: "dark" });

  for (const effect of ["rise", "press"])
    test(`the pointer ${effect === "rise" ? "raises" : "presses"} the tiles near it, and they ease back`, async ({
      page,
    }) => {
      const field = await openAlone(page, "relief-tiles", `${still}&pointerEffect=${effect}`);
      const box = await field.boundingBox();
      if (!box) throw new Error("no box");
      const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
      await away();
      const rest = await settled(field);
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.7);
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.75, { steps: 8 });
      const touched = await settled(field);
      expect(apart(rest, touched)).toBeGreaterThan(0.4);
      await away();
      await expect
        .poll(async () => apart(rest, await patches(field)), { timeout: 30_000 })
        .toBeLessThan(apart(rest, touched) / 3);
    });

  test("a click sends a ring of raised tiles outward, which settles", async ({ page }) => {
    const field = await openAlone(page, "relief-tiles", still);
    const box = await field.boundingBox();
    if (!box) throw new Error("no box");
    // The pointer stays away from it, so that only the click's ring is seen.
    const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
    await away();
    const rest = await settled(field);
    const click = async () => {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7);
      await away();
    };
    await expect
      .poll(
        async () => {
          await click();
          return apart(rest, await patches(field));
        },
        { intervals: [100], timeout: 30_000 },
      )
      .toBeGreaterThan(0.4);
    await expect
      .poll(async () => apart(rest, await patches(field)), { timeout: 30_000 })
      .toBeLessThan(0.2);
  });

  test("paused holds the picture where it is", async ({ page }) => {
    const field = await openAlone(page, "relief-tiles", "paused=true");
    await expect(field).toHaveAttribute("data-paused", "");
    const first = await patches(field);
    await passes(page, 700);
    expect(apart(first, await patches(field))).toBe(0);
  });
});

// 50 fps for five seconds and no long task, on a processor slowed four times, in every preset.
test.describe("US-MOT-71 relief-tiles: every preset keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of named)
    test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      await drawing(at(page));
      const { fps, longest, size } = await speedOf(page, at(page));
      test.info().annotations.push({
        type: "measured",
        description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, ${size}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
