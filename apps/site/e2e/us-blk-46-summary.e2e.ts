import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

test.describe("US-BLK-46 Order summary", () => {
  test("keeps the summary in view while a long form scrolls on a desktop", async ({ page }) => {
    const block = await openBlock(page, "checkout-01", { width: 1280 });
    await page.setViewportSize({ width: 1280, height: 720 });
    await block.getByRole("radio", { name: "Card", exact: true }).click();
    await block.getByLabel("Security code").scrollIntoViewIfNeeded();
    await expect(block.getByRole("heading", { name: "Order summary" })).toBeInViewport();
  });

  test("shows the photos, and follows a cart changed in another tab", async ({ page, context }) => {
    const block = await openBlock(page, "checkout-01");
    const photo = block.getByRole("list", { name: "Items" }).locator("img").first();
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    const other = await context.newPage();
    await openBlock(other, "checkout-01");
    await other.evaluate(() =>
      localStorage.setItem(
        "kolam-storefront-01-cart",
        JSON.stringify([{ id: "clay-diya-pair", quantity: 1 }]),
      ),
    );
    await expect(block.getByRole("button", { name: /^Pay/ })).toHaveText("Pay ₹1,549");
    await expect(block.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  });

  test("keeps the coupon's chip and the minus in place from right to left", async ({ page }) => {
    const block = await openBlock(page, "checkout-01", { query: "?dir=rtl" });
    await block.getByLabel("Coupon code").fill("FIRST10");
    await block.getByRole("button", { name: "Apply" }).click();
    await expect(block.getByText("−₹745")).toBeVisible();
    const chip = await place(block.locator("[data-slot=badge]", { hasText: "FIRST10" }));
    const apply = await place(block.getByRole("button", { name: "Apply" }));
    expect(chip.x).toBeGreaterThan(apply.right);
  });
});
