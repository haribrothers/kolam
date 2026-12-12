import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

// Number field is Base UI only: with Radix chosen, the Base UI file serves both.
for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-05 NumberField (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/number-field?primitives=${primitives}`);
    });

    test("changes by 1, 10 and 100 on Up, Shift + Up and Page Up, and jumps to max on End", async ({
      page,
    }) => {
      const seats = page.getByRole("textbox", { name: "Seats" });
      await seats.focus();
      await page.keyboard.press("ArrowUp");
      await expect(seats).toHaveValue("5");
      await page.keyboard.press("Shift+ArrowUp");
      await expect(seats).toHaveValue("15");
      await page.keyboard.press("PageUp");
      await expect(seats).toHaveValue("115");
      await page.keyboard.press("End");
      await expect(seats).toHaveValue("500");
      await page.keyboard.press("Home");
      await expect(seats).toHaveValue("1");
      await expect(page.getByRole("button", { name: "Decrease" }).first()).toBeDisabled();
    });

    test('shows "1,200" once the field loses focus after typing "1200"', async ({ page }) => {
      const amount = page.getByRole("textbox", { name: "Amount" });
      await amount.fill("");
      await amount.pressSequentially("1200");
      await expect(amount).toHaveValue("1200");
      await page.keyboard.press("Tab");
      await expect(amount).toHaveValue("1,200");
    });

    test("is 38 px tall at md, shows the focus halo, and the unit after the number", async ({
      page,
    }) => {
      const seats = page.getByRole("textbox", { name: "Seats" });
      const group = seats.locator("xpath=..");
      expect(await group.evaluate((el) => el.getBoundingClientRect().height)).toBe(38);
      await seats.click();
      expect(await group.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("inset");
      const width = page.getByRole("textbox", { name: "Width" });
      const number = await width.boundingBox();
      const unit = await page.getByText("px", { exact: true }).boundingBox();
      expect(unit && number && unit.x - (number.x + number.width)).toBeLessThan(12);
    });
  });
}

floatingLabelTests({
  item: "number-field",
  surface: "[role=group]",
  rest: async (field, page) => {
    await field.getByRole("textbox").fill("");
    await leave(page);
  },
});
