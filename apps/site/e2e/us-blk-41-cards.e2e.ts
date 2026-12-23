import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

const mug = "[data-product=kolam-mug-indigo]";

test.describe("US-BLK-41 Save and add from the grid", () => {
  test("shows Add to cart over the bottom of the photo on hover, and on keyboard focus", async ({
    page,
  }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    const card = shop.locator(mug);
    const add = card.getByRole("button", { name: /^Add to cart/ });
    await expect(add).toHaveCSS("opacity", "0");
    await card.hover();
    await expect(add).toHaveCSS("opacity", "1");
    const [button, photo] = [await place(add), await place(card.locator("img").locator(".."))];
    expect(button.bottom).toBeLessThanOrEqual(photo.bottom);
    expect(button.y).toBeGreaterThan(photo.y + photo.height / 2);
    await page.mouse.move(0, 0);
    await expect(add).toHaveCSS("opacity", "0");
    await card.getByRole("link").focus();
    await expect(add).toHaveCSS("opacity", "1");
  });

  test("raises the count, says what was added and leads to the cart", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    await expect(shop.getByRole("link", { name: "Cart, 4 items" })).toBeVisible();
    await shop.locator(mug).hover();
    await shop
      .locator(mug)
      .getByRole("button", { name: /^Add to cart/ })
      .click();
    await expect(shop.getByRole("link", { name: "Cart, 5 items" })).toBeVisible();
    await expect(page.getByText("Added Kolam Mug, Indigo to cart")).toBeVisible();
    await page.getByRole("button", { name: "View cart" }).click();
    await expect(page).toHaveURL(/\/preview\/checkout-01/);
  });

  test("fills the heart with the accent colour, and remembers it and the cart", async ({
    page,
  }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    const heart = shop.getByRole("button", { name: "Save Kolam Mug, Indigo" });
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    const accent = await heart.evaluate((el) => {
      const probe = document.createElement("i");
      probe.style.color = "var(--accent)";
      el.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
    await expect(heart.locator("svg")).toHaveCSS("fill", accent);
    await shop
      .locator(mug)
      .getByRole("button", { name: /^Add to cart/ })
      .click();
    await page.reload();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    await expect(shop.getByRole("link", { name: "Cart, 5 items" })).toBeVisible();
  });

  test.describe("touch", () => {
    test.use({ hasTouch: true, isMobile: true });

    test("always shows Add to cart, under the price", async ({ page }) => {
      const shop = await openBlock(page, "storefront-01", { width: 390 });
      const card = shop.locator(mug);
      const add = card.getByRole("button", { name: /^Add to cart/ });
      await expect(add).toHaveCSS("opacity", "1");
      const [button, price] = [await place(add), await place(card.getByText("₹1,200"))];
      expect(button.y).toBeGreaterThanOrEqual(price.bottom);
      expect(button.height).toBeGreaterThanOrEqual(44);
    });
  });
});
