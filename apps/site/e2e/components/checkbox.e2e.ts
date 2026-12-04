import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-06 Checkbox (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/checkbox?primitives=${primitives}`);
    });

    test("draws an 18 px box and toggles with Space, with the focus ring", async ({ page }) => {
      const weekly = page.getByRole("checkbox", { name: "Weekly digest" });
      const size = await weekly.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.width, r.height];
      });
      expect(size).toEqual([18, 18]);
      await weekly.focus();
      await page.keyboard.press("Space");
      await expect(weekly).not.toBeChecked();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      expect(await weekly.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Space");
      await expect(weekly).toBeChecked();
    });

    test("ticks every child from an indeterminate Select all", async ({ page }) => {
      const all = page.getByRole("checkbox", { name: "Select all" });
      await expect(all).toHaveAttribute("aria-checked", "mixed");
      await all.click();
      for (const name of ["Invoices", "Receipts", "Reminders"]) {
        await expect(page.getByRole("checkbox", { name })).toBeChecked();
      }
    });

    test("toggles from anywhere on a card, which is at least 44 px tall", async ({ page }) => {
      const box = page.getByRole("checkbox", { name: "Share usage data" });
      const card = page.locator("label", { has: box });
      expect((await card.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      const area = await card.boundingBox();
      if (!area) throw new Error("no card");
      await page.mouse.click(area.x + area.width - 12, area.y + area.height / 2);
      await expect(box).toBeChecked();
    });

    test('says "Accept to continue" and sets aria-invalid when the licence is unchecked on submit', async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Accept to continue")).toBeVisible();
      const licence = page.getByRole("checkbox", { name: "I accept the licence" });
      await expect(licence).toHaveAttribute("aria-invalid", "true");
      expect(await licence.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
        "0px 0px 0px 3px",
      );
    });
  });
}
