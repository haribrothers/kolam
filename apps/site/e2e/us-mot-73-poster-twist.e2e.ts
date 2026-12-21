import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { apart, drawing, onStage, patches, speedOf } from "./support/patches";

const address = "/effects/poster-twist/playground";
const presets = ["cinema-hall", "temple-scroll", "kite-festival"] as const;

const columnIn = (page: Page) => onStage(page, "poster-twist");

async function open(page: Page, query = "") {
  await openAnimation(page, `${address}?${query}`);
  const column = columnIn(page);
  await drawing(column);
  await expect(column).toHaveAttribute("data-drawn", "");
  return column;
}

/** How light each patch is, by column then row of a 24 × 12 grid. */
const lightAt = (picture: number[][], x: number, y: number) => {
  const [r = 0, g = 0, b = 0] = picture[y * 24 + x] ?? [];
  return 0.3 * r + 0.6 * g + 0.1 * b;
};

test.describe("US-MOT-73 poster twist", () => {
  test("lies flat in the middle and wrings narrower above and below it", async ({ page }) => {
    // With no twist, the poster above the middle is as wide as the middle; with it, narrower.
    const width = async (query: string) => {
      await open(page, query);
      const picture = await patches(columnIn(page), 24, 12);
      const ground = lightAt(picture, 0, 6);
      const across = (row: number) =>
        Array.from(
          { length: 24 },
          (_, x) => Math.abs(lightAt(picture, x, row) - ground) > 12,
        ).filter(Boolean).length;
      return { middle: across(6), top: across(1) };
    };
    const still = await width("twist=0");
    const wrung = await width("twist=1&turn=180");
    expect(wrung.middle, "the middle stays as wide").toBeGreaterThanOrEqual(still.middle - 1);
    expect(wrung.top, "the poster coming in is narrower").toBeLessThan(still.top);
  });

  test("moves a poster with Next and the Down key, and says which one politely", async ({
    page,
  }) => {
    const column = await open(page);
    const before = await patches(column);
    await column.getByRole("button", { name: "Next poster" }).click();
    await expect(column.getByText(/^2 of 6: /)).toBeAttached();
    await page.waitForTimeout(800);
    expect(apart(before, await patches(column))).toBeGreaterThan(2);
    await column.focus();
    await page.keyboard.press("ArrowDown");
    await expect(column.getByText(/^3 of 6: /)).toBeAttached();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(column.getByText(/^1 of 6: /)).toHaveAttribute("aria-live", "polite");
  });

  test("never holds the page's scroll: the wheel scrolls the page and the column moves with it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 600 });
    const column = await open(page);
    const before = await patches(column);
    await column.hover();
    const top = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(top);
    await page.waitForTimeout(400);
    expect(apart(before, await patches(column))).toBeGreaterThan(1);
  });

  test("lies flat with reduced motion, and the buttons still move it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, address);
    const column = columnIn(page);
    await expect(column).toHaveAttribute("data-still", "");
    await expect(column.locator("canvas")).toHaveCount(0);
    await expect(column.locator("li[data-poster] img").first()).toBeVisible();
    await column.getByRole("button", { name: "Next poster" }).click();
    await expect(column.getByText(/^2 of 6: /)).toBeAttached();
  });

  test("takes the whole width under 640 px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const column = await open(page);
    const picture = await patches(column, 24, 12);
    const ground = lightAt(picture, 0, 0);
    const lit = Array.from(
      { length: 24 },
      (_, x) => Math.abs(lightAt(picture, x, 6) - ground) > 12,
    ).filter(Boolean).length;
    expect(lit).toBeGreaterThanOrEqual(20);
  });

  for (const preset of presets)
    test(`${preset} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      const column = await open(page, `preset=${preset}&speed=2`);
      const { fps, longest, size } = await speedOf(page, column);
      const description = `${fps.toFixed(1)} fps, ${Math.round(longest)} ms, ${size}`;
      test.info().annotations.push({ type: "measured", description });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
