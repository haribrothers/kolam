import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { measureTouchTargets } from "./support/touch-targets";

// Axe and touch targets over the homepage with every phase shipped (the staging-only preview),
// so the sections held back for later phases are checked before they go out. The shipped
// homepage is covered with the rest of the site shell.

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test(`the full homepage has no axe violations · ${scheme} · ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      // Tiles fade text in and out on their loops; axe reads a fading line as low contrast, so the
      // scan runs with every tile at rest in its finished state, as the other site pages do.
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.goto("/system/home-preview");
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test.describe("full homepage touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("has 44 × 44 px touch targets at 390 px under a coarse pointer", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/system/home-preview");
    const small = await measureTouchTargets(page, "site");
    expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual([]);
  });
});
