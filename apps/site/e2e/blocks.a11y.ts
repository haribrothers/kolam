import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { measureTouchTargets } from "./support/touch-targets";

// Axe and touch targets over the block gallery's pages, and over each block on its own in every
// width it is drawn for, in light and dark and right to left.
const pages = [
  "/blocks",
  "/blocks/marketing",
  "/blocks/hero-sections",
  "/blocks/hero-sections/hero-02",
  "/blocks/hero-sections/hero-02?view=code",
  "/blocks/features",
  "/blocks/pricing",
  "/blocks/cta-faq-footers",
  "/blocks/authentication",
  "/blocks/onboarding",
  "/blocks/dashboard-shells",
  "/blocks/empty-error-states",
  "/blocks/ecommerce",
  "/blocks/storefronts",
  "/blocks?q=hero",
  "/blocks?q=refnds",
];
const blocks = [
  "hero-01",
  "hero-02",
  "features-02",
  "pricing-02",
  "testimonials-01",
  "cta-01",
  "faq-01",
  "footer-02",
  "sign-in-01",
  "sign-up-01",
  "otp-01",
  "reset-01",
  "onboarding-02",
  "sidebar-02",
  "dashboard-01",
  "settings-01",
  "empty-01",
  "empty-02",
  "error-404",
  "error-500",
  "maintenance-01",
  "storefront-01",
];

async function settled(page: Page) {
  await page.waitForLoadState("networkidle");
  // A preview far below the fold shows its placeholder, which pulses until someone scrolls to it.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY,
      ),
  );
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test(`the block gallery has no axe violations · ${scheme} · ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of pages) {
        await page.goto(path);
        await settled(page);
        // A preview is a document of its own, checked on its own below; merged into this one, its
        // navigation would clash with the site's.
        const results = await new AxeBuilder({ page })
          .exclude("[data-slot=block-preview] iframe")
          .analyze();
        expect(results.violations, path).toEqual([]);
      }
    });
  }

  for (const block of blocks) {
    test(`${block} has no axe violations and never scrolls sideways · ${scheme}`, async ({
      page,
    }) => {
      for (const width of [390, 768, 1280]) {
        for (const dir of ["ltr", "rtl"]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/preview/${block}?mode=${scheme}&dir=${dir}`);
          await expect(page.locator("main[data-ready]")).toBeVisible();
          await settled(page);
          const name = `${block} · ${width} px · ${dir}`;
          expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([]);
          await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            name,
          ).toBe(0);
        }
      }
    });
  }
}

test.describe("touch", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("the gallery and its blocks have 44 × 44 px touch targets", async ({ page }) => {
    for (const path of [...pages, ...blocks.map((block) => `/preview/${block}`)]) {
      await page.goto(path);
      await settled(page);
      const small = await measureTouchTargets(page, path);
      expect(
        small,
        small.map((target) => `${target.target}: ${target.width} × ${target.height}`).join("\n"),
      ).toEqual([]);
    }
  });
});
