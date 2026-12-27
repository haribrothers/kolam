import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import {
  boxOf,
  inStage,
  scrollStageTo,
  scrollStageUntil,
  stageScroll,
  withoutTimelines,
} from "./support/stage-scroll";

/** Scroll grow and scroll tilt, scrolled in a preview. */

/** How far a panel leans, from the depth in its transform: 0 is upright. */
const lean = (panel: Locator) =>
  panel.evaluate((node) => Math.abs(new DOMMatrix(getComputedStyle(node).transform).m23));

/** The frame that grows: the box its corners are in. */
const frameOf = (page: Page) =>
  inStage(page, "scroll-grow")
    .locator("div", { has: page.locator("> [data-corner]") })
    .last();

for (const timelines of [true, false]) {
  test.describe(`US-MOT-36 ${timelines ? "with" : "without"} scroll-driven animations`, () => {
    test.use({ viewport: { width: 1440, height: 1000 } });
    test.beforeEach(async ({ page }) => {
      if (!timelines) await withoutTimelines(page);
    });

    test("the frame pins and grows from 42% to the full width, then holds", async ({ page }) => {
      await openAnimation(page, "/effects/scroll-grow");
      const grow = inStage(page, "scroll-grow");
      const share = async () => (await boxOf(frameOf(page))).width / (await boxOf(grow)).width;
      await scrollStageUntil(page, grow);
      await expect.poll(share).toBeCloseTo(0.42, 1);
      const tall = (await boxOf(stageScroll(page))).height;
      await scrollStageUntil(page, grow, -tall * 0.6);
      const [frame, view] = [await boxOf(frameOf(page)), await boxOf(stageScroll(page))];
      // Pinned: still in the middle of the preview, though the page went on.
      expect(frame.y + frame.height / 2 - view.y).toBeCloseTo(view.height / 2, -1);
      await scrollStageUntil(page, grow, -tall * 1.25);
      await expect.poll(share).toBeCloseTo(1, 2);
      await scrollStageUntil(page, grow, -tall * 1.5);
      await expect.poll(share).toBeCloseTo(1, 2);
    });

    test("the panel leans as it comes in and is upright by the middle of the view", async ({
      page,
    }) => {
      await openAnimation(page, "/effects/scroll-tilt");
      const tilt = inStage(page, "scroll-tilt");
      const view = await boxOf(stageScroll(page));
      await scrollStageUntil(page, tilt, view.height * 0.95);
      const panel = tilt.locator("> div");
      await expect.poll(() => lean(panel)).toBeGreaterThan(0.00001);
      const tall = await tilt.evaluate((node) => (node as HTMLElement).offsetHeight);
      await scrollStageUntil(page, tilt, (view.height - tall) / 2);
      await expect.poll(() => lean(panel)).toBeLessThan(0.00001);
    });
  });
}

test.describe("US-MOT-36 Media that moves with the scroll", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("only transform, opacity and the timeline's own properties animate, and the layout keeps its height", async ({
    page,
  }) => {
    for (const name of ["scroll-grow", "scroll-tilt"]) {
      await openAnimation(page, `/effects/${name}`);
      const properties = await inStage(page, name).evaluate((node) => [
        ...new Set(
          node
            .getAnimations({ subtree: true })
            .flatMap((one) => (one.effect as KeyframeEffect).getKeyframes())
            .flatMap((frame) => Object.keys(frame))
            .filter((key) => !["offset", "computedOffset", "easing", "composite"].includes(key)),
        ),
      ]);
      expect(properties.length).toBeGreaterThan(0);
      for (const property of properties) expect(["transform", "opacity"]).toContain(property);
      const height = await stageScroll(page).evaluate((box) => box.scrollHeight);
      await scrollStageTo(page, height / 2);
      expect(await stageScroll(page).evaluate((box) => box.scrollHeight)).toBe(height);
    }
  });

  test("under reduced motion the media is full width and the panel upright from the start", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/scroll-grow");
    const grow = inStage(page, "scroll-grow");
    await expect(grow).toHaveAttribute("data-still", "");
    await scrollStageUntil(page, grow);
    expect((await boxOf(grow.locator("img"))).width).toBeCloseTo((await boxOf(grow)).width, 0);
    await openAnimation(page, "/effects/scroll-tilt");
    const tilt = inStage(page, "scroll-tilt");
    await expect(tilt).toHaveAttribute("data-still", "");
    expect(await lean(tilt.locator("> div"))).toBe(0);
  });
});
