import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

test.describe("US-CMP-05 InputGroup", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/input-group");
  });

  test('names the price field with its currency, "₹ … per month"', async ({ page }) => {
    await expect(page.getByRole("textbox", { name: "Monthly price ₹ per month" })).toHaveValue(
      "1,200",
    );
  });

  test('keeps decorative addons ("https://", ".dev") out of the name', async ({ page }) => {
    await expect(page.getByRole("textbox", { name: "Website", exact: true })).toHaveValue("acme");
  });

  test("is 32, 38 and 44 px tall at sm, md and lg", async ({ page }) => {
    const height = (name: string) =>
      page
        .getByRole("textbox", { name, exact: true })
        .evaluate((el) => el.parentElement?.getBoundingClientRect().height);
    expect(await height("Small")).toBe(32);
    expect(await height("Website")).toBe(38);
    expect(await height("Large")).toBe(44);
  });

  test("shows the focus halo on the group and tabs from the input to the button", async ({
    page,
  }) => {
    const email = page.getByRole("textbox", { name: "Invite a teammate" });
    await email.click();
    const group = email.locator("xpath=..");
    expect(await group.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("inset");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Invite" })).toBeFocused();
  });

  test("shows the invalid halo on the group", async ({ page }) => {
    const group = page.getByRole("textbox", { name: "Custom domain" }).locator("xpath=..");
    expect(await group.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
      "0px 0px 0px 3px",
    );
  });
});

floatingLabelTests({
  item: "input-group",
  surface: "[data-slot=input-group]",
  rest: async (field, page) => {
    await field.locator("input").fill("");
    await leave(page);
  },
});
