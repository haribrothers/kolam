import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

const line = "[data-slot=kolam-pattern] path:last-of-type";
const animation = (el: Element) => getComputedStyle(el).animationName;

test.describe("US-BLK-36 Empty states", () => {
  test("empty-01 draws its line once, and stands still with reduced motion", async ({ page }) => {
    const moving = await openBlock(page, "empty-01");
    expect(await moving.locator(line).last().evaluate(animation)).toBe("kolam-pattern-trace");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const still = await openBlock(page, "empty-01");
    expect(await still.locator(line).last().evaluate(animation)).toBe("none");
    await expect(still.locator("[data-slot=kolam-pattern]")).toBeVisible();
  });

  test("empty-02 works from the keyboard, inside a phone", async ({ page }) => {
    const block = await openBlock(page, "empty-02", { width: 320 });
    await block.getByRole("searchbox").focus();
    await page.keyboard.press("Tab");
    await expect(block.getByRole("button", { name: "Remove Status: Paid" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(block.getByText("clear the filter to search")).toBeVisible();
    await expect(block.getByRole("searchbox")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
