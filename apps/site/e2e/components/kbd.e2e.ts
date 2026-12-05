import { expect, type Page, test } from "@playwright/test";

const keysOf = (page: Page) =>
  page
    .getByTestId("kbd-search")
    .locator("[data-slot=kbd-key]")
    .evaluateAll((keys) =>
      keys.map((key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent),
    );

test.describe("US-CMP-21 Kbd", () => {
  test('shows "⌘ K" for mod+K on macOS', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "platform", { get: () => "MacIntel" });
      Object.defineProperty(navigator, "userAgentData", { get: () => ({ platform: "macOS" }) });
    });
    await page.goto("/preview/kbd");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect.poll(() => keysOf(page)).toEqual(["⌘", "K"]);
  });

  test('shows "Ctrl K" for mod+K elsewhere', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "platform", { get: () => "Win32" });
      Object.defineProperty(navigator, "userAgentData", { get: () => ({ platform: "Windows" }) });
    });
    await page.goto("/preview/kbd");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect.poll(() => keysOf(page)).toEqual(["Ctrl", "K"]);
  });

  test("each key is 20 px tall", async ({ page }) => {
    await page.goto("/preview/kbd");
    const key = page.getByTestId("kbd-single").locator("[data-slot=kbd-key]");
    expect((await key.boundingBox())?.height).toBe(20);
  });
});
