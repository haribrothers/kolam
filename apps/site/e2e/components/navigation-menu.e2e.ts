import { expect, type Page, test } from "@playwright/test";

const productLinks = [
  "Components 98 building blocks",
  "Blocks Ready-made sections",
  "Templates Full apps to start from",
  "Studio Design your theme",
];

const panelLinks = (page: Page) =>
  page.locator("[data-slot=navigation-menu-panel]").getByRole("link");

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-17 NavigationMenu (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/navigation-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("moves between the top-level triggers with Tab", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Main" });
      await nav.getByRole("button", { name: "Products" }).focus();
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("button", { name: "Resources" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("link", { name: "Docs" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("link", { name: "Pricing" })).toBeFocused();
    });

    for (const key of ["Enter", "ArrowDown"]) {
      test(`opens the "Products" panel with ${key}`, async ({ page }) => {
        const trigger = page.getByRole("button", { name: "Products" });
        await trigger.focus();
        await page.keyboard.press(key);
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expect(panelLinks(page)).toHaveText(
          productLinks.map((text) => new RegExp(text.replace(" ", "\\s*"))),
        );
        const panel = await page
          .locator("[data-slot=navigation-menu-panel]")
          .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
        const anchor = await trigger.evaluate(
          (el) => el.getBoundingClientRect().toJSON() as DOMRect,
        );
        expect(panel.top).toBeGreaterThanOrEqual(anchor.bottom);
        expect(panel.width).toBeLessThanOrEqual(640);
      });
    }

    test("closes the panel on Esc and returns focus to its trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Products" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(panelLinks(page)).toHaveCount(4);
      await page.keyboard.press("Escape");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(panelLinks(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });

    test("closes on Esc from a link in the panel, focusing its trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Products" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(panelLinks(page)).toHaveCount(4);
      await panelLinks(page).first().focus();
      await page.keyboard.press("Escape");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    });

    test("hides the sheet button on wide screens", async ({ page }) => {
      await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
    });
  });

  test.describe(`US-CMP-17 NavigationMenu on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test("becomes a sheet with the same links under 640 px", async ({ page }) => {
      await page.goto(`/preview/navigation-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("button", { name: "Products" })).toBeHidden();
      await expect(nav.getByRole("link", { name: "Docs" })).toBeHidden();
      await nav.getByRole("button", { name: "Menu" }).click();
      const sheet = page.getByRole("dialog", { name: "Navigation" });
      await expect(sheet).toBeVisible();
      expect(
        await sheet
          .getByRole("link")
          .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
      ).toEqual([
        "#components",
        "#blocks",
        "#templates",
        "#studio",
        "#guides",
        "#changelog",
        "#docs",
        "#pricing",
      ]);
      // Measured once the sheet has slid fully in.
      await expect.poll(() => sheet.evaluate((el) => el.getBoundingClientRect().left)).toBe(0);
      const box = await sheet.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      expect(box.height).toBe(700);
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(nav.getByRole("button", { name: "Menu" })).toBeFocused();
    });
  });
}
