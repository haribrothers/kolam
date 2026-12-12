import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

// Combobox is Base UI only; with Radix picked, the preview renders the same Base UI file.
for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-09 Combobox (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/combobox?primitives=${primitives}`);
    });

    test('filters to the labels containing "Ind", under the field and as wide', async ({
      page,
    }) => {
      const input = page.getByRole("combobox", { name: "Country" });
      await input.pressSequentially("Ind");
      const listbox = page.getByRole("listbox");
      await expect(listbox.getByRole("option")).toHaveText([
        "British Indian Ocean",
        "India",
        "Indonesia",
      ]);
      await expect(page.getByText("3 results")).toBeAttached();
      // Measured once it has finished growing in.
      await page
        .locator("[data-slot=combobox-popup]")
        .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => {}));
      const group = await page
        .locator("[data-slot=combobox-group]")
        .first()
        .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      const popup = await page
        .locator("[data-slot=combobox-popup]")
        .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      expect(popup.top).toBeGreaterThanOrEqual(group.bottom);
      expect(Math.abs(popup.width - group.width)).toBeLessThanOrEqual(1);
    });

    test("picks with Down and Enter", async ({ page }) => {
      const input = page.getByRole("combobox", { name: "Country" });
      await input.pressSequentially("indo");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(input).toHaveValue("Indonesia");
      await expect(page.getByRole("listbox")).toBeHidden();
    });

    test('says No countries match "Narnia" when nothing matches', async ({ page }) => {
      await page.getByRole("combobox", { name: "Country" }).pressSequentially("Narnia");
      await expect(page.getByText('No countries match "Narnia"')).toBeVisible();
    });

    test("removes the last chip with Backspace in the empty input", async ({ page }) => {
      const input = page.getByRole("combobox", { name: "Frameworks" });
      await expect(page.getByLabel("Tailwind", { exact: true })).toBeVisible();
      await input.focus();
      await page.keyboard.press("Backspace");
      await expect(page.getByLabel("Tailwind", { exact: true })).toHaveCount(0);
      await expect(page.getByLabel("React", { exact: true })).toBeVisible();
    });

    test("shows the field focus halo while the input has focus", async ({ page }) => {
      const group = page.locator("[data-slot=combobox-group]").first();
      await page.getByRole("combobox", { name: "Country" }).focus();
      await expect
        .poll(() => group.evaluate((el) => getComputedStyle(el).boxShadow))
        .not.toBe("none");
    });
  });
}

floatingLabelTests({
  item: "combobox",
  surface: "[data-slot=combobox-group]",
  rise: async (field, page) => {
    await field.locator("input").first().click();
    await page.getByRole("option", { name: "India", exact: true }).click();
    await leave(page);
  },
});
