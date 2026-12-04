import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`Toggle (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/toggle?primitives=${primitives}`);
    });

    test("is 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
      const height = (name: string) =>
        page
          .getByRole("button", { name, exact: true })
          .evaluate((el) => el.getBoundingClientRect().height);
      expect(await height("Bold, small")).toBe(32);
      expect(await height("Bold, medium")).toBe(38);
      expect(await height("Bold, large")).toBe(44);
    });

    test("flips aria-pressed with Enter and Space and shows the focus ring", async ({ page }) => {
      const italic = page.getByRole("button", { name: "Italic", exact: true });
      await page.getByRole("button", { name: "Bold", exact: true }).focus();
      await page.keyboard.press("Tab");
      await expect(italic).toBeFocused();
      expect(await italic.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Enter");
      await expect(italic).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Space");
      await expect(italic).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByRole("button", { name: "Italic", exact: true })).toBeVisible();
    });
  });
}
