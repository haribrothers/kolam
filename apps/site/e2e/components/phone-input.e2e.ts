import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

test.describe("PhoneInput", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/phone-input");
  });

  test("opens the country list with Enter and filters it as the person types", async ({ page }) => {
    const country = page.getByRole("combobox", { name: /^Country/ });
    await country.focus();
    await page.keyboard.press("Enter");
    const search = page.getByRole("combobox", { name: "Search countries" });
    await expect(search).toBeFocused();
    await page.keyboard.type("In");
    const options = page.getByRole("option");
    await expect(options.filter({ hasText: "India +91" })).toBeVisible();
    await expect(options.filter({ hasText: "Indonesia +62" })).toBeVisible();
    await expect(options.filter({ hasText: "Germany" })).toHaveCount(0);
    await options.filter({ hasText: "Indonesia +62" }).click();
    await expect(page.getByRole("combobox", { name: "Country: Indonesia +62" })).toBeVisible();
    await expect(page.getByText("+629876543210")).toBeVisible();
  });

  test("formats as the person types and checks the length on blur", async ({ page }) => {
    const field = page.getByRole("textbox", { name: "Indian mobile number" });
    await field.pressSequentially("98765");
    await field.blur();
    await expect(page.getByText("Indian numbers have 10 digits")).toBeVisible();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await field.focus();
    await page.keyboard.press("End");
    await page.keyboard.type("43210");
    await expect(field).toHaveValue("98765 43210");
    await expect(page.getByText("Indian numbers have 10 digits")).toHaveCount(0);
  });

  test("keeps the caret after the same digit when editing the middle", async ({ page }) => {
    const field = page.getByRole("textbox", { name: "Indian mobile number" });
    await field.pressSequentially("9876543210");
    await expect(field).toHaveValue("98765 43210");
    // Put the caret after "98" and delete the 8.
    await field.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 2));
    await page.keyboard.press("Backspace");
    await page.keyboard.type("1");
    await expect(field).toHaveValue("91765 43210");
  });

  test("the whole field shows the focus halo while the number has focus", async ({ page }) => {
    const field = page.getByRole("textbox", { name: "Mobile number", exact: true });
    await field.focus();
    const box = field.locator("..");
    expect(await box.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
  });
});

floatingLabelTests({
  item: "phone-input",
  surface: "[data-slot=phone-input] > div",
  rest: async (field, page) => {
    await field.getByRole("textbox").fill("");
    await leave(page);
  },
});
