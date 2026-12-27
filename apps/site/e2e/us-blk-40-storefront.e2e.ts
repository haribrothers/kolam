import { expect, test } from "@playwright/test";
import { gridOf, openBlock, place } from "./support/block-preview";

const cards = "[data-slot=product-card]";

test.describe("US-BLK-40 Storefront with a banner and a grid", () => {
  test("has 4 columns from 1280 px, 3 from 1024 px and 2 below", async ({ page }) => {
    for (const [width, columns] of [
      [1440, 4],
      [1280, 4],
      [1279, 3],
      [1024, 3],
      [1023, 2],
      [640, 2],
      [390, 2],
    ] as const) {
      const shop = await openBlock(page, "storefront-01", { width });
      expect((await gridOf(shop.locator(cards))).columns, `${width} px`).toBe(columns);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        `${width} px`,
      ).toBe(0);
    }
  });

  test("draws the photos at 4:3, every one of them loaded", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    const photos = shop.locator(`${cards} img`);
    await expect(photos).toHaveCount(8);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => photo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
        .toBe(800);
    }
    const { width, height } = await place(photos.first().locator(".."));
    expect(width / height).toBeCloseTo(4 / 3, 1);
  });

  test("keeps the picked category and order in the address, through a reload", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    await shop.getByRole("link", { name: "Shop the edit" }).click();
    await expect(shop.getByText("2 products")).toBeVisible();
    await shop.getByRole("combobox", { name: "Sort" }).click();
    await page.getByRole("option", { name: "Price: high to low" }).click();
    await expect(shop.locator(cards).first()).toContainText("Brass Lota Vase");
    await expect(page).toHaveURL(/category=festive&sort=price-desc/);
    await page.reload();
    await expect(shop.getByText("2 products")).toBeVisible();
    await expect(shop.locator(cards).first()).toContainText("Brass Lota Vase");
  });

  test("says Garden is empty, and shows everything again", async ({ page }) => {
    const shop = await openBlock(page, "storefront-01", { width: 1440 });
    await shop.getByRole("button", { name: "Garden" }).click();
    await expect(shop.getByText("Nothing in Garden yet.")).toBeVisible();
    await shop.getByRole("button", { name: "Show all" }).click();
    await expect(shop.locator(cards)).toHaveCount(8);
  });
});
