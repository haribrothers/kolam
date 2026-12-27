import { expect, test } from "@playwright/test";
import { openAnimation, pickPreset } from "./support/animation-playground";
import { flashes, libraryViewport, openTogether, setHidden } from "./support/library-rules";
import {
  apart,
  downloaded,
  drawing,
  lightness,
  onStage,
  patches,
  settled,
  speedOf,
} from "./support/patches";
import { textContrast } from "./support/quiet";

const playground = "/backgrounds/zari-bands/playground";
const presets = ["temple-silk", "wedding-zari", "satin", "copper", "moonlit"] as const;
const all = presets.map((name) => ({ name, url: `${playground}?preset=${name}` }));

test.describe("US-MOT-70 zari-bands", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const)
    test(`fills the box in every preset, each its own, without a flash (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const opened = await openTogether(page, all);
      for (const { frame } of opened.frames) await drawing(onStage(frame, "zari-bands"));
      expect(await flashes(page, opened, 4_000)).toEqual([]);
      await setHidden(opened, true);
      const pictures: number[][][] = [];
      for (const { name, frame } of opened.frames) {
        const picture = await patches(onStage(frame, "zari-bands"));
        // Bright folds and dark ones in each half: the bands reach from side to side.
        for (const half of [0, 12]) {
          const light = lightness(
            picture.filter((_, i) => Math.floor((i % 24) / 12) * 12 === half),
          );
          expect
            .soft(Math.max(...light) - Math.min(...light), `${name}, the half at ${half}`)
            .toBeGreaterThan(40);
        }
        pictures.push(picture);
      }
      for (const [i, one] of pictures.entries())
        for (const [j, other] of pictures.slice(i + 1).entries())
          expect
            .soft(apart(one, other), `${presets[i]} and ${presets[i + 1 + j]}`)
            .toBeGreaterThan(12);
      expect(opened.errors).toEqual([]);
    });

  for (const scheme of ["light", "dark"] as const)
    test(`leaves the text readable in every preset (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const opened = await openTogether(page, all);
      for (const { frame } of opened.frames) await drawing(onStage(frame, "zari-bands"));
      for (const { name, frame } of opened.frames)
        expect
          .soft(await textContrast(onStage(frame, "zari-bands")), name)
          .toBeGreaterThanOrEqual(4.5);
    });

  test("prints its highlights as ink on a light page and as light on a dark one", async ({
    page,
  }) => {
    const middle: Record<string, number> = {};
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await openAnimation(page, `${playground}?speed=0&entrance=false`);
      const bands = onStage(page, "zari-bands");
      await drawing(bands);
      const light = lightness(await settled(bands)).sort((a, b) => a - b);
      middle[scheme] = light[Math.floor(light.length / 2)] ?? 0;
    }
    expect(middle.light).toBeGreaterThan(130);
    expect(middle.dark).toBeLessThan(110);
  });

  test("shows still bands in its colours without WebGL2", async ({ page }) => {
    const without = await openTogether(page, all, { withoutWebGL: true });
    for (const { name, frame } of without.frames) {
      await expect(onStage(frame, "zari-bands").locator("[data-fallback]"), name).toBeVisible();
      await expect(onStage(frame, "zari-bands").locator("canvas"), name).toHaveCount(0);
    }
    expect(without.errors).toEqual([]);
  });

  test("shows the still version when the context is lost", async ({ page }) => {
    const opened = await openTogether(page, all.slice(0, 1));
    const frame = opened.frames[0]?.frame;
    if (!frame) throw new Error("no frame");
    await drawing(onStage(frame, "zari-bands"));
    await frame.evaluate(() => {
      for (const context of window.libraryWatch.contexts)
        context.getExtension("WEBGL_lose_context")?.loseContext();
    });
    await expect(onStage(frame, "zari-bands").locator("[data-fallback]")).toBeVisible();
    expect(opened.errors.filter((error) => !error.includes("CONTEXT_LOST"))).toEqual([]);
  });

  test("holds one still frame with reduced motion and ignores the pointer", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, playground);
    const bands = onStage(page, "zari-bands");
    await drawing(bands);
    await expect(bands).toHaveAttribute("data-still", "");
    const before = await patches(bands);
    await bands.hover({ position: { x: 60, y: 60 } });
    expect(apart(before, await patches(bands))).toBe(0);
  });
});

test.describe("US-MOT-70 zari-bands answers", () => {
  test.use({ colorScheme: "dark" });

  test("the light goes after the pointer along the bands, and back when it leaves", async ({
    page,
  }) => {
    await openAnimation(page, `${playground}?speed=0&entrance=false&quietZone=off&grain=0`);
    const bands = onStage(page, "zari-bands");
    await drawing(bands);
    const rest = await settled(bands);
    const box = await bands.boundingBox();
    if (!box) throw new Error("no box");
    /** How light the left quarter is beside the right one. */
    const left = (picture: number[][]) => {
      const light = lightness(picture);
      const side = (from: number) =>
        light.filter((_, i) => i % 24 >= from && i % 24 < from + 6).reduce((a, b) => a + b, 0);
      return side(0) / side(18);
    };
    await page.mouse.move(box.x + box.width * 0.08, box.y + box.height * 0.6, { steps: 8 });
    const near = await settled(bands);
    await page.mouse.move(box.x + box.width * 0.92, box.y + box.height * 0.4, { steps: 8 });
    const far = await settled(bands);
    expect(left(near)).toBeGreaterThan(left(far) * 1.3);
    await page.mouse.move(2, 2);
    expect(apart(rest, await settled(bands))).toBeLessThan(1);
  });

  test("the light drifts by itself on a touch screen", async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await openAnimation(page, playground);
    const bands = onStage(page, "zari-bands");
    await drawing(bands);
    const first = await patches(bands);
    await expect(async () => {
      expect(apart(first, await patches(bands))).toBeGreaterThan(5);
    }).toPass({ timeout: 30_000 });
    await context.close();
  });

  test("can be downloaded as it stands on the stage", async ({ page }) => {
    await openAnimation(page, `${playground}?preset=copper&entrance=false`);
    await drawing(onStage(page, "zari-bands"));
    const { name, light } = await downloaded(page);
    expect(name).toBe("zari-bands-1920x1080.jpg");
    expect(Math.max(...light) - Math.min(...light)).toBeGreaterThan(40);
  });

  test("a preset takes its shape, light and colours at once", async ({ page }) => {
    await openAnimation(page, `${playground}`);
    await pickPreset(page, "Copper");
    await expect(page).toHaveURL(/\?preset=copper$/);
    await drawing(onStage(page, "zari-bands"));
  });
});

// The speed rule for every item measures its defaults only, so each preset is measured here too.
test.describe("US-MOT-70 zari-bands keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 1 });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const { name, url } of all)
    test(`zari-bands ${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, url);
      await drawing(onStage(page, "zari-bands"));
      const { fps, longest, size } = await speedOf(page, onStage(page, "zari-bands"));
      test.info().annotations.push({
        type: "measured",
        description: `${fps.toFixed(1)} fps, ${longest} ms, ${size}`,
      });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
