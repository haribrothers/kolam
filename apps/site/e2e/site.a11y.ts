import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { measureTouchTargets } from "./support/touch-targets";

// Axe over the site shell: header, footer, docs shell, legal pages and the 404 page, in light and
// dark, at desktop and phone widths, with the phone menu and search dialog open.
const pages = [
  "/",
  "/docs",
  "/docs/installation",
  "/legal/terms",
  "/legal/privacy",
  "/legal/licence",
  "/no-such-page",
];

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1280, 390]) {
    test.describe(`site shell · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      for (const path of pages) {
        test(`${path} has no axe violations`, async ({ page }) => {
          await page.goto(path);
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations).toEqual([]);
        });
      }
    });
  }

  test(`the phone menu has no axe violations · ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/docs");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test(`the search dialog and the docs menu have no axe violations · ${scheme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/docs/installation");
    await page.getByRole("button", { name: /^Search docs/ }).click();
    await expect(page.getByRole("dialog", { name: "Search docs" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Docs menu" }).click();
    await expect(page.getByRole("dialog", { name: "Docs" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test.describe("site shell touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const path of ["/", "/docs/installation", "/legal/licence", "/no-such-page"]) {
    test(`${path} has 44 × 44 px touch targets at 390 px under a coarse pointer`, async ({
      page,
    }) => {
      await page.goto(path);
      const small = await measureTouchTargets(page, "site");
      expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual(
        [],
      );
    });
  }

  test("the phone menu has 44 × 44 px touch targets", async ({ page }) => {
    await page.goto("/docs");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    await page.waitForTimeout(400);
    const small = await measureTouchTargets(page, "site");
    expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual([]);
  });
});
