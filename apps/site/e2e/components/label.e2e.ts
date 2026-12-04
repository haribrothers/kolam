import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`Label (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/label?primitives=${primitives}`);
    });

    test("is 13 px medium, and a click focuses its control", async ({ page }) => {
      const label = page.locator("label", { hasText: "Display name" });
      const font = await label.evaluate((el) => {
        const style = getComputedStyle(el);
        return { size: style.fontSize, weight: style.fontWeight };
      });
      expect(font).toEqual({ size: "13px", weight: "500" });
      await label.click();
      await expect(page.getByRole("textbox", { name: "Display name" })).toBeFocused();
    });

    test("reads Work email * and Company (optional)", async ({ page }) => {
      await expect(page.locator("label", { hasText: "Work email" })).toHaveText("Work email *");
      await expect(page.locator("label", { hasText: "Company" })).toHaveText("Company (optional)");
      await expect(page.getByRole("textbox", { name: "Company (optional)" })).toBeVisible();
    });
  });
}
