import { expect, test } from "@playwright/test";

test.describe("US-CMP-24 Alert", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/alert");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test('gives only the urgent alert role="alert"', async ({ page }) => {
    const main = page.locator("main");
    await expect(main.getByRole("alert")).toHaveCount(1);
    await expect(main.getByRole("alert")).toContainText("Payment failed");
    await expect(main.getByRole("alert")).toContainText("Check the card details and try again.");
    await expect(page.locator("[data-slot=alert]:not([role])")).toHaveCount(3);
  });

  test("makes the action a normal Tab stop", async ({ page }) => {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Manage seats" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Dismiss" })).toBeFocused();
  });

  test("shows each variant's icon in its status colour", async ({ page }) => {
    const colours = await page
      .locator("[data-slot=alert-icon]")
      .evaluateAll((icons) => icons.map((icon) => getComputedStyle(icon).color));
    expect(new Set(colours).size).toBe(4);
  });
});
