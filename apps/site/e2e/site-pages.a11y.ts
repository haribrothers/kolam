import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { measureTouchTargets } from "./support/touch-targets";

// Axe over the changelog, the roadmap, the themes gallery, the showcase, the motion preset gallery,
// a motion preset page, the icon browser, the illustrations gallery and the avatar generator, and
// over their states sheets (sample releases, paid themes with the Studio buttons, sample sites), in
// light and dark, at desktop and phone widths.
const pages = [
  "/changelog",
  "/roadmap",
  "/themes",
  "/showcase",
  "/motion",
  "/motion/fade-up",
  "/icons",
  "/illustrations",
  "/avatars",
  "/system/changelog-states",
  "/system/themes-states",
  "/system/showcase-states",
];

// Pages whose previews keep moving, so axe runs over them in their own tests; here they are
// checked for holding still under reduced motion and for touch targets.
const livePages = ["/effects", "/backgrounds", "/interactions"];

/** Hydrated, and nothing still fading or sliding: axe reads colours as they end up. */
async function settled(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
}

for (const scheme of ["light", "dark"] as const) {
  for (const width of [1440, 390]) {
    test.describe(`site pages · ${scheme} · ${width} px`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: scheme });

      for (const path of pages) {
        test(`${path} has no axe violations`, async ({ page }) => {
          await page.goto(path);
          await settled(page);
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations).toEqual([]);
        });
      }
    });
  }

  test(`a longer and a filtered changelog, paid themes and an empty showcase category have no axe violations · ${scheme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/system/changelog-states");
    await settled(page);
    await page.getByRole("button", { name: "Show older releases" }).click();
    await settled(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/system/changelog-states?area=components");
    await settled(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/system/themes-states?filter=pro");
    await settled(page);
    await expect(page.getByTestId("theme-card")).toHaveCount(3);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/showcase?category=docs");
    await settled(page);
    await expect(page.getByText("No sites here yet.")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("the pages hold still under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of [...pages, ...livePages]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    // A short fade as the page opens may still be on its way out.
    const moving = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) => animation.playState === "running")
            .filter((animation) => {
              const timing = animation.effect?.getComputedTiming();
              return Number(timing?.duration ?? 0) > 100 || timing?.iterations === Infinity;
            }).length,
      );
    await expect.poll(moving, { message: path }).toBe(0);
  }
});

test.describe("site pages touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const path of [...pages, ...livePages]) {
    test(`${path} has 44 × 44 px touch targets at 390 px under a coarse pointer`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const small = await measureTouchTargets(page, "site");
      expect(small, small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n")).toEqual(
        [],
      );
    });
  }
});
