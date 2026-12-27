import { expect, test } from "@playwright/test";
import { gridOf, openBlock, place } from "./support/block-preview";

const cartKey = "kolam-storefront-01-cart";

test.describe("US-BLK-47 Order confirmation", () => {
  test("has the order beside the thanks on a desktop and under it on a phone", async ({ page }) => {
    const block = await openBlock(page, "order-confirmation-01", { width: 1440 });
    const thanks = block.getByRole("heading", { level: 1 });
    const bought = block.getByRole("region", { name: "Your order" });
    const shop = block.getByRole("link", { name: "Continue shopping" });
    expect((await place(bought)).x).toBeGreaterThan((await place(thanks)).right);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(async () => (await place(bought)).y - (await place(shop)).bottom)
      .toBeGreaterThan(0);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });

  test("runs the tracker across a desktop and down a phone", async ({ page }) => {
    const block = await openBlock(page, "order-confirmation-01");
    const marks = block.locator("[data-slot=stepper-indicator]");
    expect(await gridOf(marks)).toEqual({ columns: 4, rows: 1 });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => gridOf(marks)).toEqual({ columns: 1, rows: 4 });
  });

  test("opens with an empty cart, and stays so after a reload", async ({ page }) => {
    await openBlock(page, "order-confirmation-01");
    await page.evaluate(
      (key) => localStorage.setItem(key, '[{"id":"clay-diya-pair","quantity":4}]'),
      cartKey,
    );
    for (let visit = 0; visit < 2; visit += 1) {
      const block = await openBlock(page, "order-confirmation-01");
      await expect(block.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
      expect(await page.evaluate((key) => localStorage.getItem(key), cartKey)).toBe("[]");
    }
  });

  test("draws its mark once and leaves it", async ({ page }) => {
    const block = await openBlock(page, "order-confirmation-01");
    const mark = block.locator("[data-slot=kolam-check]");
    await expect(mark).toHaveAttribute("data-drawn", "");
    await expect
      .poll(() =>
        mark.evaluate(
          (el) =>
            el.getAnimations({ subtree: true }).filter((one) => one.playState === "running").length,
        ),
      )
      .toBe(0);
  });

  test("shows the mark still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const block = await openBlock(page, "order-confirmation-01");
    const mark = block.locator("[data-slot=kolam-check]");
    await expect(mark).toHaveAttribute("data-still", "");
    expect(await mark.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  });

  test("reaches both of the app's actions with the keyboard", async ({ page }) => {
    const block = await openBlock(page, "order-confirmation-01");
    await block.getByRole("button", { name: "Track order" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Sample only. Tracking for MTI-20481 opens here.")).toBeVisible();
    await block.getByRole("button", { name: "Download invoice" }).focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText("Sample only. The invoice for MTI-20481 downloads here."),
    ).toBeVisible();
  });
});
