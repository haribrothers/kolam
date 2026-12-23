import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-BLK-43 Choosing and buying", () => {
  test("carries the cart over to the checkout with Buy now", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    await block.getByRole("button", { name: "Increase" }).click();
    await block.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/preview/checkout-01");
    const checkout = page.locator('[data-slot="checkout-01"]');
    await expect(checkout.getByRole("button", { name: /^Pay/ })).toHaveText("Pay ₹2,400");
  });

  test("adds to the count in the header and says so", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    await block.getByRole("button", { name: "Increase" }).click();
    await block.getByRole("button", { name: "Add to cart" }).click();
    await expect(block.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
    await expect(
      page.locator("[data-slot=toast]", { hasText: "Added Kolam Mug, Indigo to cart" }),
    ).toBeVisible();
  });

  test("puts less before the number and more after it", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    const less = await place(block.getByRole("button", { name: "Decrease" }));
    const number = await place(block.getByRole("textbox", { name: "Quantity" }));
    const more = await place(block.getByRole("button", { name: "Increase" }));
    expect(less.right).toBeLessThanOrEqual(number.x + 1);
    expect(number.right).toBeLessThanOrEqual(more.x + 1);
  });

  test("picks a glaze with the arrow keys and shows where the focus is", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    await block.getByRole("radio", { name: "Indigo" }).focus();
    await page.keyboard.press("ArrowRight");
    const mustard = block.getByRole("radio", { name: "Mustard" });
    await expect(mustard).toBeChecked();
    await expect(mustard).toBeFocused();
    await expect(mustard).not.toHaveCSS("box-shadow", "none");
    await expect(block.getByText("Mustard", { exact: true })).toBeVisible();
  });

  test("opens the PIN code with the keyboard and gives the focus back", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    const change = block.getByRole("button", { name: "Change PIN code" });
    await change.focus();
    await page.keyboard.press("Enter");
    const pin = page.getByLabel("PIN code", { exact: true });
    await expect(pin).toBeFocused();
    await pin.fill("5600");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Enter a 6-digit PIN code.")).toBeVisible();
    await pin.fill("600004");
    await page.keyboard.press("Enter");
    await expect(pin).toBeHidden();
    await expect(change).toBeFocused();
    await expect(block.getByText("Delivers by Thu, 3 Dec to 600004")).toBeVisible();
  });

  test("fits a touch phone, with ten in view and targets of 44 px", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const block = await openBlock(page, "product-detail-01", { width: 390 });
    const quantity = block.getByRole("textbox", { name: "Quantity" });
    await quantity.fill("10");
    expect(
      await quantity.evaluate((el: HTMLInputElement) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0);
    for (const label of ["Add to cart", "Buy now", "Change PIN code"]) {
      const { height } = await place(block.getByRole("button", { name: label }));
      expect(height).toBeGreaterThanOrEqual(44);
    }
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await context.close();
  });
});
