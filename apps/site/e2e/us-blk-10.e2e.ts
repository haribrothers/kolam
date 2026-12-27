import { expect, test } from "@playwright/test";

test.describe("US-BLK-10 Copy a block's install command", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  const clipboard = (page: import("@playwright/test").Page) =>
    page.evaluate(() => navigator.clipboard.readText());

  test("copies the command from the detail page by keyboard", async ({ page }) => {
    await page.goto("/blocks/hero-sections/hero-02");
    await page.waitForLoadState("networkidle");
    const button = page.getByRole("button", { name: "npx kolamui add hero-02 Copy" });
    const code = button.locator("code");
    expect(await code.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist Mono");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "npx kolamui add hero-02 Copied" }),
    ).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /^Copied$/ })).toHaveCount(1);
    expect(await clipboard(page)).toBe("npx kolamui add hero-02");
    await expect(button).toBeVisible({ timeout: 4000 });
  });

  test("copies from a frame's icon with Space", async ({ page }) => {
    await page.goto("/blocks/hero-sections");
    await page.waitForLoadState("networkidle");
    const button = page.getByRole("button", { name: "Copy install command for hero-01" });
    await button.focus();
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("data-copied", "true");
    expect(await clipboard(page)).toBe("npx kolamui add hero-01");
  });

  for (const path of ["/blocks/hero-sections/hero-02", "/blocks/hero-sections"]) {
    test(`selects the command and says which keys copy it when the clipboard is blocked · ${path}`, async ({
      page,
    }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: () => Promise.reject(new DOMException("Blocked")) },
        });
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("button", { name: /hero-02( Copy)?$/ })
        .and(page.locator("button"))
        .click();
      const keys = await page.evaluate(() => (/Mac/.test(navigator.platform) ? "⌘C" : "Ctrl+C"));
      await expect(page.locator("[data-slot=tooltip]")).toHaveText(`Press ${keys} to copy.`);
      expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
        "npx kolamui add hero-02",
      );
    });
  }
});
