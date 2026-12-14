import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Axe over the Motion page's "Make your own preset" section, after its tile has played, in light
// and dark.

for (const scheme of ["light", "dark"] as const) {
  test(`Make your own preset has no axe violations after the tile plays · ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/docs/motion");
    await page.getByRole("button", { name: "Replay drop-in" }).click();
    const tile = page.locator("[data-slot=own-preset-tile]");
    await expect(tile.locator("[data-playing]")).toBeVisible();
    await expect
      .poll(() =>
        tile
          .locator("[data-playing]")
          .evaluate((el) => el.getAnimations()[0]?.playState ?? "finished"),
      )
      .toBe("finished");
    const results = await new AxeBuilder({ page }).include("[data-slot=own-preset]").analyze();
    expect(results.violations).toEqual([]);
  });
}
