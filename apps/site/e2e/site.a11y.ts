import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./support/test";
import { measureTouchTargets } from "./support/touch-targets";

// Axe over the site shell: header, footer, docs shell, legal pages and the 404 page, in light and
// dark, at desktop and phone widths, with the phone menu and search dialog open.
const pages = [
  "/",
  "/docs",
  "/docs/installation",
  "/docs/theming",
  "/docs/motion",
  "/docs/ai-mcp",
  "/docs/kolam-json",
  "/docs/cli",
  "/docs/cli/init",
  "/docs/merging-updates",
  "/docs/migrate-from-shadcn",
  "/docs/start-a-registry",
  "/docs/build-on-kolam",
  "/docs/publish-a-registry",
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
    await page.getByRole("button", { name: /^Search/ }).click();
    const search = page.getByRole("dialog", { name: "Search Kolam" });
    await expect(search).toBeVisible();
    await expect(search.getByRole("option").first()).toBeVisible();
    // The dialog fades in; check its colours once it has.
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState !== "running"),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // With results, and with nothing found.
    await search.getByRole("combobox").fill("button");
    await expect(search.getByRole("option", { name: /Button/ }).first()).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await search.getByRole("combobox").fill("zebra");
    await expect(search.getByText('No results for "zebra"')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Styling rows with their pictures, a scope token with its listing, and the icon grid.
    await search.getByRole("combobox", { name: "Search Kolam" }).fill("inter");
    await expect(search.locator("[data-picture=font]").first()).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await search.getByRole("combobox", { name: "Search Kolam" }).fill("theme:");
    await expect(search.getByRole("button", { name: "Remove the Themes filter" })).toBeVisible();
    await expect(search.locator("[data-picture=theme]").first()).toBeVisible();
    // The chips fade between pressed and not; check their colours once they have.
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState !== "running"),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await search.getByRole("button", { name: "Remove the Themes filter" }).click();
    await search.getByRole("combobox", { name: "Search Kolam" }).fill("icon:arrow");
    await expect(search.getByRole("listbox", { name: "Works in every pack" })).toBeVisible();
    await expect(search.getByRole("listbox", { name: /^More in / })).toBeVisible();
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState !== "running"),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Docs menu" }).click();
    await expect(page.getByRole("dialog", { name: "Docs" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test(`the search dialog on a phone has no axe violations · ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/docs");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    const search = page.getByRole("dialog", { name: "Search Kolam" });
    await expect(search.getByRole("button", { name: "Cancel" })).toBeVisible();
    await search.getByRole("combobox", { name: "Search Kolam" }).fill("calendar");
    await expect(search.getByRole("option").first()).toBeVisible();
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState !== "running"),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test.describe("site shell touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const path of ["/", "/docs/installation", "/legal/licence", "/no-such-page"]) {
    test(`${path} has 44 × 44 px touch targets at 390 px under a coarse pointer`, async ({
      page,
    }) => {
      // The home page's rows of cards stand still, so each card is measured whole, not as the
      // sliver of one that is moving off the screen.
      await page.emulateMedia({ reducedMotion: "reduce" });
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
