import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-06 RadioGroup (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/radio-group?primitives=${primitives}`);
    });

    test("tabs in on the selected item, and Down focuses and selects the next", async ({
      page,
    }) => {
      const monthly = page.getByRole("radio", { name: "Monthly" });
      const yearly = page.getByRole("radio", { name: "Yearly" });
      await expect(monthly).toBeChecked();
      await page.keyboard.press("Tab");
      await expect(monthly).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(yearly).toBeFocused();
      await expect(yearly).toBeChecked();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(yearly).toBeFocused();
      expect(await yearly.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
    });

    test("draws an 18 px circle, and cards at least 44 px tall", async ({ page }) => {
      const size = await page.getByRole("radio", { name: "Monthly" }).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.width, r.height];
      });
      expect(size).toEqual([18, 18]);
      const team = page.getByRole("radio", { name: "Team" });
      const card = page.locator("label", { has: team });
      expect((await card.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await card.click({ position: { x: 120, y: 10 } });
      await expect(team).toBeChecked();
    });
  });
}
