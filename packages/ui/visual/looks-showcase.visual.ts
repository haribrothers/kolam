import { expect, test } from "@playwright/test";
import { looks } from "./looks";

/** The built-in looks, each captured on the looks showcase's sample screen. */
const showcaseLooks = ["flat", "glass", "brutal", "material", "enterprise"] as const;

// US-TOK-22: the showcase is the one place visual snapshots run in every look. The sample screen
// (app header, billing card, invoices card with the Export menu open, the photo card and its
// floating player) on the look's own ground, in light, dark and high contrast, animation paused.
for (const id of showcaseLooks) {
  for (const look of looks) {
    test(`looks showcase · ${id} · ${look}`, async ({ page }) => {
      await page.goto(`/looks/${id}?look=${look}`);
      const screen = page.getByTestId("looks-screen");
      await expect(screen).toBeVisible();
      await expect(screen.locator("[data-slot=dropdown-menu-popup]")).toBeVisible();
      await expect
        .poll(() =>
          screen.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      await page.evaluate(() => document.fonts.ready);
      await expect(screen).toHaveScreenshot(`looks-showcase-${id}-${look}.png`);
    });
  }
}
