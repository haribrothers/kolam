import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Axe over the Type page in light and dark, in each sample language and with browse mode on, at
// desktop and phone widths, and over the typography docs.

/** Hydrated, fonts in, nothing still moving: axe reads colours as they end up. */
async function settled(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test.describe(`Type page · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      for (const path of [
        "/type",
        "/type?pairing=editorial&mode=dark",
        "/type?pairing=devanagari&sample=hi",
        "/type?pairing=tamil&sample=ta",
        "/docs/typography",
      ]) {
        test(`${path} has no axe violations`, async ({ page }) => {
          await page.goto(path);
          await settled(page);
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations).toEqual([]);
        });
      }

      test("browse mode and a shuffle notice have no axe violations", async ({ page }) => {
        await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
          route.fulfill({ status: 200, contentType: "text/css", body: "" }),
        );
        await page.goto("/type");
        await settled(page);
        await page.getByRole("switch", { name: "Browse all Google Fonts" }).click();
        await expect(page.getByTestId("google-browser").getByRole("listitem")).toHaveCount(8);
        await page.getByRole("button", { name: /Shuffle/ }).click();
        await expect(page.getByTestId("type-notice")).toBeVisible();
        await settled(page);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    });
  }
}
