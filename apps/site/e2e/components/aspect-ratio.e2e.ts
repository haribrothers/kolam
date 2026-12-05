import { expect, test } from "@playwright/test";

test.describe("US-CMP-27 AspectRatio", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/aspect-ratio");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  for (const [label, ratio] of [
    ["16:9", 16 / 9],
    ["4:3", 4 / 3],
    ["1:1", 1],
    ["9:16", 9 / 16],
  ] as const) {
    test(`keeps ${label}`, async ({ page }) => {
      const box = await page.getByTestId(`ratio-${label}`).boundingBox();
      expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(ratio, 1);
    });
  }

  test("follows its width with the CSS aspect-ratio property", async ({ page }) => {
    const video = page.getByTestId("video");
    expect(await video.evaluate((el) => getComputedStyle(el).aspectRatio)).toMatch(/^1\.77/);
    expect(await video.evaluate((el) => getComputedStyle(el).paddingBottom)).toBe("0px");
    for (const width of [480, 320, 160]) {
      await page.getByTestId("video-frame").evaluate((el, w) => {
        el.style.width = `${w}px`;
      }, width);
      const box = await video.boundingBox();
      expect(box?.width).toBe(width);
      expect(box?.height).toBeCloseTo((width * 9) / 16, 0);
    }
  });
});
