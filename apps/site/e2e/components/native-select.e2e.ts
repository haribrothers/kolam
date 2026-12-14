import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

test.describe("US-CMP-08 NativeSelect", () => {
  test("is 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
    await page.goto("/preview/native-select");
    const height = (name: string) =>
      page
        .getByRole("combobox", { name, exact: true })
        .evaluate((el) => el.getBoundingClientRect().height);
    expect(await height("Small")).toBe(32);
    expect(await height("Medium")).toBe(38);
    expect(await height("Large")).toBe(44);
  });

  test('shows "Pick a country" when submitted empty', async ({ page }) => {
    await page.goto("/preview/native-select?p.required=true");
    const select = page.getByRole("combobox", { name: "Country" });
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Pick a country")).toBeVisible();
    await expect(select).toHaveAttribute("aria-invalid", "true");
    await expect(select).toBeFocused();
    await select.selectOption("in");
    await expect(page.getByText("Pick a country")).toBeHidden();
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("still works and submits its value", async ({ page }) => {
      await page.goto("/preview/native-select?p.required=true");
      // Field links its label once the page runs; the select is found by its form name here.
      const select = page.locator("select[name=country]");
      // Required and empty: the browser itself keeps the form from submitting.
      await page.getByRole("button", { name: "Save" }).click();
      expect(new URL(page.url()).searchParams.has("country")).toBe(false);
      await select.selectOption("in");
      await page.getByRole("button", { name: "Save" }).click();
      await page.waitForURL(/country=in/);
      expect(new URL(page.url()).searchParams.get("country")).toBe("in");
    });
  });
});

floatingLabelTests({
  item: "native-select",
  surface: "select",
  rise: async (field, page) => {
    await field.locator("select").selectOption("in");
    await leave(page);
  },
});
