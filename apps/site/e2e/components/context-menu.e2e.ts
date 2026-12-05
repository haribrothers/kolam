import { expect, type Page, test } from "@playwright/test";

const popupBox = (page: Page) =>
  page
    .locator("[data-slot=context-menu-popup]")
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-15 ContextMenu (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/context-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("opens at the pointer on right-click", async ({ page }) => {
      const area = page.getByRole("group", { name: "Canvas" });
      const areaBox = await area.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      const x = areaBox.left + 200;
      const y = areaBox.top + 120;
      await page.mouse.click(x, y, { button: "right" });
      await expect(page.getByRole("menu")).toBeVisible();
      const popup = await popupBox(page);
      expect(Math.abs(popup.left - x)).toBeLessThanOrEqual(12);
      expect(Math.abs(popup.top - y)).toBeLessThanOrEqual(12);
      await expect(page.getByRole("menuitem", { name: "Reload" })).toBeVisible();
    });

    test("runs an action and also offers it on the toolbar", async ({ page }) => {
      const area = page.getByRole("group", { name: "Canvas" });
      await area.click({ button: "right", position: { x: 40, y: 20 } });
      await page.getByRole("menuitem", { name: "Reload" }).click();
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByRole("status")).toHaveText("Last action: Reload");
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(page.getByRole("status")).toHaveText("Last action: Back");
    });

    for (const [name, keys] of [
      ["Shift + F10", ["Shift+F10"]],
      ["the Menu key", ["ContextMenu"]],
    ] as const) {
      test(`opens at the focused item with ${name}`, async ({ page }) => {
        const file = page.getByRole("button", { name: "Hero.png" });
        await file.focus();
        const item = await file.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
        for (const key of keys) await page.keyboard.press(key);
        await expect(page.getByRole("menu")).toBeVisible();
        const popup = await popupBox(page);
        expect(Math.abs(popup.left - item.left)).toBeLessThanOrEqual(12);
        expect(Math.abs(popup.top - item.bottom)).toBeLessThanOrEqual(12);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("menu")).toBeHidden();
      });
    }

    test("toggles Show grid and stays open", async ({ page }) => {
      await page.getByRole("group", { name: "Canvas" }).click({
        button: "right",
        position: { x: 40, y: 20 },
      });
      const grid = page.getByRole("menuitemcheckbox", { name: "Show grid" });
      await expect(grid).toHaveAttribute("aria-checked", "true");
      await grid.click();
      await expect(grid).toHaveAttribute("aria-checked", "false");
      await expect(page.getByRole("menu")).toBeVisible();
    });
  });

  test.describe(`US-CMP-15 ContextMenu long-press (${primitives})`, () => {
    test.use({ hasTouch: true });

    test("opens at the finger after a 500 ms press", async ({ page, context }) => {
      await page.goto(`/preview/context-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const area = page.getByRole("group", { name: "Canvas" });
      const areaBox = await area.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      const x = Math.round(areaBox.left + 220);
      const y = Math.round(areaBox.top + 130);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      const start = Date.now();
      await page.waitForTimeout(300);
      expect(await page.getByRole("menu").isVisible()).toBe(false);
      // Open by 650 ms: well before the 700 ms some primitives wait by default.
      await expect(page.getByRole("menu")).toBeVisible({ timeout: 650 - (Date.now() - start) });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      const popup = await popupBox(page);
      expect(Math.abs(popup.left - x)).toBeLessThanOrEqual(16);
      expect(Math.abs(popup.top - y)).toBeLessThanOrEqual(16);
    });
  });
}
