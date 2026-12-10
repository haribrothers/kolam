import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Axe over the liquid glass and specular pages (their scene with each effect on, both on, and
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

      for (const name of ["liquid-glass", "specular"] as const) {
        test(`/effects/${name} has no axe violations`, async ({ page }) => {
          await page.goto(`/effects/${name}`);
          await expect(
            page.locator(
              `[data-testid=effect-playground][${name === "liquid-glass" ? "data-liquid" : "data-highlight"}]`,
            ),
          ).toBeVisible();
          await settled(page);
          expect(await violations(page)).toEqual([]);
        });
      }

      test("/effects/liquid-glass has none with both effects on, the light moved and reduced motion", async ({
        page,
      }) => {
        await page.goto("/effects/liquid-glass");
        await expect(page.locator("[data-testid=effect-playground][data-liquid]")).toBeVisible();
        await page.getByRole("switch", { name: "Moving highlight" }).click();
        const dialog = page.locator('[data-testid=glass-scene] [data-slot="dialog-content"]');
        await dialog.scrollIntoViewIfNeeded();
        const box = await dialog.boundingBox();
        if (box) await page.mouse.move(box.x + 40, box.y + 30);
        await settled(page);
        expect(await violations(page)).toEqual([]);
        await page.getByRole("switch", { name: "Reduced motion" }).click();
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
