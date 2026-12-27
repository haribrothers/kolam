import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Axe over the glass refraction and specular pages (their scene with each effect on, both on, and
// with reduced motion) in light and dark, at desktop and phone widths.

/**
 * Hydrated, and nothing still fading or sliding: axe reads colours as they end up. The glass
 * header turns solid with scrolling, so its scroll-driven animation is not waited for.
 */
async function settled(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          !(animation.timeline instanceof DocumentTimeline) ||
          animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
}

const violations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations;

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test.describe(`glass component effects · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      for (const name of ["glass-refraction", "specular"] as const) {
        test(`/interactions/${name} has no axe violations`, async ({ page }) => {
          await page.goto(`/interactions/${name}`);
          await expect(
            page.locator(
              `[data-testid=effect-playground][${name === "glass-refraction" ? "data-liquid" : "data-highlight"}]`,
            ),
          ).toBeVisible();
          await settled(page);
          expect(await violations(page)).toEqual([]);
        });
      }

      test("/interactions/glass-refraction has none with both effects on, the light moved and reduced motion", async ({
        page,
      }) => {
        await page.goto("/interactions/glass-refraction?highlight=true");
        await expect(page.locator("[data-testid=effect-playground][data-highlight]")).toBeVisible();
        const dialog = page.locator('[data-testid=glass-scene] [data-slot="dialog-content"]');
        await dialog.scrollIntoViewIfNeeded();
        const box = await dialog.boundingBox();
        if (box) await page.mouse.move(box.x + 40, box.y + 30);
        await settled(page);
        expect(await violations(page)).toEqual([]);
        await page.goto("/interactions/glass-refraction?highlight=true&stage-motion=reduced");
        await expect(page.locator("[data-testid=playground-stage][data-reduced]")).toBeVisible();
        await settled(page);
        const scene = await new AxeBuilder({ page })
          .include('[data-testid="glass-scene"]')
          .analyze();
        expect(scene.violations).toEqual([]);
        expect(scene.passes.length).toBeGreaterThan(0);
      });
    });
  }
}
