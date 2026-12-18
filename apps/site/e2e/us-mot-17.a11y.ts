import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Axe over ripple's page (its playground at rest, in the stage's other mode, and with ink on a
// button) and over the effects gallery with its "Component effects" section, in light and dark,
// at desktop and phone widths.

/**
 * Hydrated, and nothing still fading or sliding: axe reads colours as they end up. The busy
 * button's spinner turns for as long as the page is open, so it is not waited for.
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
          animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
}

const violations = async (page: Page) => (await new AxeBuilder({ page }).analyze()).violations;

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test.describe(`component effects · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      test("/interactions/ripple has no axe violations", async ({ page }) => {
        await page.goto("/interactions/ripple");
        await expect(page.locator("[data-testid=effect-playground][data-effect-on]")).toBeVisible();
        await settled(page);
        expect(await violations(page)).toEqual([]);
      });

      test("/interactions/ripple has none with the stage in the other mode and ink on a button", async ({
        page,
      }) => {
        await page.goto("/interactions/ripple");
        await expect(page.locator("[data-testid=effect-playground][data-effect-on]")).toBeVisible();
        await page
          .getByRole("radiogroup", { name: "Mode" })
          .getByRole("radio", { name: scheme === "light" ? "Dark" : "Light" })
          .click();
        await settled(page);
        expect(await violations(page)).toEqual([]);
        // Ink held part way, so the label is checked over it.
        await page.addStyleTag({
          content: '[data-slot="ripple-ink"]{animation-play-state:paused;animation-delay:-0.3s}',
        });
        const stage = page.getByTestId("playground-stage");
        for (const name of ["Save changes", "Cancel", "More options", "Publish"]) {
          await stage.getByRole("button", { name, exact: true }).focus();
          await page.keyboard.press("Enter");
        }
        await expect(page.locator('[data-slot="ripple-ink"]')).toHaveCount(4);
        expect(await violations(page)).toEqual([]);
      });

      test("the effects gallery with its Component effects section has no axe violations", async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto("/interactions");
        await expect(page.getByTestId("component-effects")).toBeVisible();
        await settled(page);
        expect(await violations(page)).toEqual([]);
        const section = await new AxeBuilder({ page })
          .include('[data-testid="component-effects"]')
          .analyze();
        expect(section.violations).toEqual([]);
        expect(section.passes.length).toBeGreaterThan(0);
      });
    });
  }
}
