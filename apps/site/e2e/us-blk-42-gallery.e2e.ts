import { expect, test } from "@playwright/test";
import { openBlock, place } from "./support/block-preview";

const slide = "[data-slot=carousel-slide]";

test.describe("US-BLK-42 Photos of the product", () => {
  test("has the rail down the side of the photo on a desktop", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01", { width: 1440 });
    const photo = await place(block.getByRole("img", { name: "Kolam Mug, Indigo, front" }));
    const first = await place(block.getByRole("button", { name: "Front" }));
    const second = await place(block.getByRole("button", { name: "Three-quarter" }));
    expect(first.right).toBeLessThan(photo.x);
    expect(second.y).toBeGreaterThan(first.bottom);
    expect(second.x).toBe(first.x);
    await expect(block.locator("[data-slot=carousel]")).toBeHidden();
  });

  test("rings the picked thumbnail with 1.5 px and shows its photo", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    const detail = block.getByRole("button", { name: "Detail" });
    await detail.click();
    const photo = block.getByRole("img", { name: "Kolam Mug, Indigo, detail" });
    await expect(photo).toHaveCSS("opacity", "1");
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(detail).toHaveCSS("box-shadow", /0px 0px 0px 2px.*0px 0px 0px 3\.5px/);
  });

  test("moves the focus ring and the photo with the arrow keys", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01");
    const front = block.getByRole("button", { name: "Front" });
    const next = block.getByRole("button", { name: "Three-quarter" });
    await front.focus();
    await page.keyboard.press("ArrowDown");
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute("aria-pressed", "true");
    await expect(
      block.getByRole("img", { name: "Kolam Mug, Indigo, three-quarter" }),
    ).toBeVisible();
    await page.keyboard.press("ArrowUp");
    await expect(front).toHaveAttribute("aria-pressed", "true");
  });

  test("swipes under 1024 px, with dots, above the details", async ({ page }) => {
    const block = await openBlock(page, "product-detail-01", { width: 390 });
    await expect(block.locator("[data-slot=product-photos]")).toBeHidden();
    const carousel = block.locator("[data-slot=carousel]");
    expect((await place(carousel)).bottom).toBeLessThanOrEqual(
      (await place(block.getByRole("heading", { level: 1 }))).y,
    );
    // The browser scrolls the slides itself, as a finger does.
    await carousel
      .locator("[data-slot=carousel-viewport]")
      .evaluate((box) => box.scrollBy({ left: box.clientWidth, behavior: "instant" }));
    await expect(carousel.locator(slide).nth(1)).toHaveAttribute("data-active", "true");
    const dots = carousel.locator("[data-slot=carousel-dot]");
    await expect(dots.nth(1)).toHaveAttribute("aria-current", "true");
    await dots.nth(3).click();
    await expect(carousel.locator(slide).nth(3)).toBeInViewport({ ratio: 0.9 });
  });

  test("changes the photo at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openBlock(page, "product-detail-01");
    await block.getByRole("button", { name: "Overhead" }).click();
    const photo = block.getByRole("img", { name: "Kolam Mug, Indigo, overhead" });
    expect(await photo.evaluate((img) => getComputedStyle(img).transitionProperty)).toBe("none");
  });
});
