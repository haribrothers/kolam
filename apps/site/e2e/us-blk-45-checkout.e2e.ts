import { expect, type Locator, type Page, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

const pay = (block: Locator) => block.getByRole("button", { name: /^Pay/ });
const wide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe("US-BLK-45 One-page checkout", () => {
  test("has the summary beside the form on a desktop and under it on a phone", async ({ page }) => {
    const block = await openBlock(page, "checkout-01", { width: 1440 });
    const form = block.getByRole("region", { name: "Shipping address" });
    const summary = block.getByRole("region", { name: "Order summary" });
    expect((await place(summary)).x).toBeGreaterThan((await place(form)).right);
    for (const width of [768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(async () => (await place(summary)).y - (await place(form)).bottom)
        .toBeGreaterThan(0);
      expect(await wide(page)).toBeLessThanOrEqual(0);
    }
  });

  test("brings the first field to fix into view on a phone and lets the keyboard go on", async ({
    page,
  }) => {
    const block = await openBlock(page, "checkout-01", { width: 390 });
    await pay(block).click();
    const name = block.getByLabel("Full name");
    await expect(name).toBeFocused();
    await expect(name).toBeInViewport();
    await page.keyboard.type("Meera Iyer");
    await page.keyboard.press("Tab");
    await expect(block.getByLabel("Phone")).toBeFocused();
    await expect(block.getByText("Enter your full name.")).toHaveCount(0);
  });

  test("picks the delivery and the payment with the arrow keys", async ({ page }) => {
    const block = await openBlock(page, "checkout-01");
    await block.getByRole("radio", { name: /Standard/ }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(block.getByRole("radio", { name: /Express/ })).toBeChecked();
    await expect(pay(block)).toHaveText("Pay ₹7,700");
    await block.getByRole("radio", { name: "UPI" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(block.getByRole("radio", { name: "Card", exact: true })).toBeChecked();
    await expect(block.getByLabel("Card number")).toBeVisible();
  });

  test("puts the delivery options under each other on a touch phone, with targets of 44 px", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const block = await openBlock(page, "checkout-01", { width: 390 });
    const cards = block.locator("[data-slot=radio-group] > label");
    const first = await place(cards.nth(0));
    const second = await place(cards.nth(1));
    expect(second.y).toBeGreaterThanOrEqual(first.bottom);
    for (const control of [
      cards.nth(0),
      block.getByLabel("PIN code"),
      block.getByRole("radio", { name: "UPI" }),
      block.getByRole("button", { name: "Apply" }),
      pay(block),
    ]) {
      expect((await place(control)).height).toBeGreaterThanOrEqual(44);
    }
    await context.close();
  });
});
