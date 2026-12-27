import { expect, test } from "@playwright/test";
import { gridOf, openBlock } from "./support/block-preview";

test.describe("US-BLK-18 Icon features with a stats row", () => {
  test("stacks the features and makes the stats 2 × 2 under 768 px", async ({ page }) => {
    const block = await openBlock(page, "features-02");
    const features = block.locator("li");
    const stats = block.locator("[data-slot=features-02-stats] > div");
    expect(await gridOf(features)).toEqual({ columns: 3, rows: 1 });
    expect(await gridOf(stats)).toEqual({ columns: 4, rows: 1 });
    for (const width of [767, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await gridOf(features)).columns, `${width} px`).toBe(1);
      expect(await gridOf(stats), `${width} px`).toEqual({ columns: 2, rows: 2 });
    }
  });

  test("counts up once the stats are seen, to the exact figures", async ({ page }) => {
    const block = await openBlock(page, "features-02", { width: 390 });
    const stats = block.locator("[data-slot=features-02-stats]");
    await stats.scrollIntoViewIfNeeded();
    // The line a screen reader gets has the final figure from the start.
    await expect(stats).toContainText("2,400");
    await expect
      .poll(() => stats.evaluate((el) => el.getAnimations({ subtree: true }).length))
      .toBe(0);
    expect(
      await stats
        .locator("dd")
        .first()
        .evaluate((el) => getComputedStyle(el).fontVariantNumeric),
    ).toContain("tabular-nums");
  });

  test("shows the figures at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openBlock(page, "features-02");
    const stats = block.locator("[data-slot=features-02-stats]");
    await stats.scrollIntoViewIfNeeded();
    expect(await stats.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(stats).toContainText("99.98");
  });
});
