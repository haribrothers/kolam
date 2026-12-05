import { expect, type Page, test } from "@playwright/test";

/** The visible tooltip (Radix also keeps a hidden copy for screen readers). */
const tooltip = (page: Page) => page.locator("[data-slot=tooltip]");

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-14 Tooltip (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/tooltip?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("shows when the icon button gets keyboard focus, and Esc hides it", async ({ page }) => {
      await page.keyboard.press("Tab");
      const button = page.getByRole("button", { name: "Copy link" });
      await expect(button).toBeFocused();
      await expect(tooltip(page)).toBeVisible();
      await expect(tooltip(page)).toHaveText("Copy link");
      // It sits above the button by default.
      const anchor = (await button.boundingBox()) as { y: number };
      const box = (await tooltip(page).boundingBox()) as { y: number; height: number };
      expect(box.y + box.height).toBeLessThanOrEqual(anchor.y);
      await page.keyboard.press("Escape");
      await expect(tooltip(page)).toBeHidden();
      await expect(button).toBeFocused();
    });

    test("shows on hover after a short delay", async ({ page }) => {
      const start = Date.now();
      await page.getByRole("button", { name: "Delete" }).hover();
      await page.waitForTimeout(300);
      await expect(tooltip(page)).toBeHidden();
      await expect(tooltip(page)).toHaveText("Delete");
      expect(Date.now() - start).toBeGreaterThanOrEqual(550);
      await expect(tooltip(page)).toHaveAttribute("data-side", "bottom");
    });

    test('shows "Ask an owner to publish" when the disabled "Publish" button is hovered', async ({
      page,
    }) => {
      const publish = page.getByRole("button", { name: "Publish" });
      await expect(publish).toBeDisabled();
      const box = (await publish.boundingBox()) as { x: number; y: number; width: number };
      await page.mouse.move(box.x + box.width / 2, box.y + 8);
      await expect(tooltip(page)).toHaveText("Ask an owner to publish");
    });

    test('shows the shortcut in "Search ⌘K" and is at most 240 px wide', async ({ page }) => {
      await page.getByRole("button", { name: "Search" }).focus();
      await expect(tooltip(page)).toBeVisible();
      await expect(tooltip(page).locator("[data-slot=kbd]")).toHaveText("⌘K");
      await expect(tooltip(page)).toHaveText(/Search\s*⌘K/);
      const box = (await tooltip(page).boundingBox()) as { width: number };
      expect(box.width).toBeLessThanOrEqual(240);
    });
  });
}
