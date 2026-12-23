import { expect, test } from "@playwright/test";
import { gridOf, openBlock, place } from "./support/block-preview";

const bar = "[data-slot=storefront-cart-bar]";

test.describe("US-BLK-44 The shop on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("has the menu, the logo and the cart on one line, then the search, then the chips", async ({
    page,
  }) => {
    const shop = await openBlock(page, "storefront-01", { width: 390 });
    const menu = await place(shop.getByRole("button", { name: "Menu" }));
    const logo = await place(shop.getByRole("link", { name: "mitti" }));
    const cart = await place(shop.getByRole("link", { name: "Cart, 4 items" }));
    const search = await place(shop.getByPlaceholder("Search Mitti"));
    const chips = await place(shop.getByRole("group", { name: "Category" }));
    expect(menu.right).toBeLessThanOrEqual(logo.x);
    expect(cart.x).toBeGreaterThan(300);
    expect(search.y).toBeGreaterThan(menu.bottom);
    expect(chips.y).toBeGreaterThan(search.bottom);
  });

  test("scrolls the chips sideways, and brings a picked one into view", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", {
      width: 390,
      query: "?category=festive",
    });
    await expect(shop.getByRole("button", { name: "Festive" })).toBeInViewport({ ratio: 1 });
    await expect(shop.getByRole("button", { name: "All", exact: true })).not.toBeInViewport({
      ratio: 1,
    });
    // A phone widens its own viewport to a page that is too wide, so this is measured by hand.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("has two columns, with names of two lines at most", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 390 });
    expect((await gridOf(shop.locator("[data-slot=product-card]"))).columns).toBe(2);
    for (const name of await shop.locator("[data-slot=product-card] h2").all()) {
      const lines = await name.evaluate(
        (el) =>
          el.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(el).lineHeight),
      );
      expect(Math.round(lines)).toBeLessThanOrEqual(2);
    }
  });

  test("keeps the cart bar over the tabs while the page scrolls, and hides it when empty", async ({
    page,
  }) => {
    const shop = await openBlock(page, "storefront-01", { width: 390 });
    await expect(shop.locator(bar)).toContainText("4 items · ₹7,450");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const tabs = shop.getByRole("navigation", { name: "Shop tabs" });
    expect((await place(shop.locator(bar))).bottom).toBeLessThanOrEqual((await place(tabs)).y);
    // The last card ends above the bars.
    const last = shop.locator("[data-slot=product-card]").last();
    expect((await place(last)).bottom).toBeLessThanOrEqual((await place(shop.locator(bar))).y);

    await openBlock(page, "storefront-01", { width: 390, query: "?state=empty-cart" });
    await expect(shop.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
    await expect(shop.locator(bar)).toHaveCount(0);
  });

  test("has four tabs of 44 px or more, and marks the one on show", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 390 });
    const tabs = shop.getByRole("navigation", { name: "Shop tabs" }).getByRole("link");
    await expect(tabs).toHaveText(["Shop", "Search", "Saved", "Account"]);
    for (const tab of await tabs.all()) {
      const { width, height } = await place(tab);
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
    await expect(tabs.first()).toHaveAttribute("aria-current", "page");
    await tabs.nth(1).tap();
    await expect(tabs.nth(1)).toHaveAttribute("aria-current", "page");
    await expect(shop.getByPlaceholder("Search Mitti")).toBeFocused();
  });

  test("shows the tabs under 640 px only", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 639 });
    await expect(shop.getByRole("navigation", { name: "Shop tabs" })).toBeVisible();
    await page.setViewportSize({ width: 640, height: 900 });
    await expect(shop.getByRole("navigation", { name: "Shop tabs" })).toBeHidden();
  });
});
