import { expect, test } from "@playwright/test";
import { onPhone, openTemplate, sideways } from "./support/template-preview";
import { measureTouchTargets } from "./support/touch-targets";

test.describe("US-BLK-48 Landing page", () => {
  test("stands its sections under each other in order", async ({ page }) => {
    await openTemplate(page, "landing");
    const tops = [];
    for (const part of [
      page.getByRole("heading", { level: 1 }),
      page.locator("[data-slot=product-shot]"),
      page.getByText("2,400 teams use Lumen, including"),
      page.locator("#features"),
      page.locator("#customers"),
      page.locator("#pricing"),
      page.getByRole("heading", { name: "Your first dashboard is ten minutes away" }),
      page.getByRole("contentinfo"),
    ]) {
      tops.push(await part.evaluate((el) => el.getBoundingClientRect().top + window.scrollY));
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });

  test("shows the product's top in the first window of a desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openTemplate(page, "landing");
    await expect(page.locator("[data-slot=product-shot]")).toBeInViewport({ ratio: 0.3 });
  });

  test("never scrolls sideways, in either direction of writing", async ({ page }) => {
    await openTemplate(page, "landing");
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await expect.poll(() => sideways(page), `${dir} at ${width}`).toBeLessThanOrEqual(0);
      }
    }
  });

  test("has targets of 44 px on a touch screen", async ({ browser }) => {
    await onPhone(browser, async (page) => {
      await openTemplate(page, "landing");
      expect(await measureTouchTargets(page, "landing")).toEqual([]);
    });
  });
});
