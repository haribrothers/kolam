import { expect, type Page, test } from "@playwright/test";

// The band is held back until phase 5, so its behaviour is tested on the staging-only preview of
// the homepage with every phase shipped.
const preview = "/system/home-preview";
const band = (page: Page) => page.locator("[data-slot=studio-band]");
const swatch = (page: Page, token: string) => band(page).locator(`[data-swatch=${token}]`);
const background = (page: Page, token: string) =>
  swatch(page, token).evaluate((el) => getComputedStyle(el).backgroundColor);
const chartBar = (page: Page) =>
  band(page).locator("[data-slot=studio-windows] .bg-accent").first();

test.describe("US-SITE-04 Studio band with a theme switch", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("hides the whole band until phase 5 ships", async ({ page }) => {
    await page.goto("/");
    await expect(band(page)).toHaveCount(0);
    await expect(page.getByText("Design your theme.")).toHaveCount(0);
    await expect(page.getByRole("radiogroup", { name: "Theme" })).toHaveCount(0);
  });

  test("shows the copy, the theme switch, four swatches and the buttons", async ({ page }) => {
    await page.goto(preview);
    await expect(band(page)).toContainText("Kolam Studio");
    await expect(band(page).getByRole("heading", { level: 2 })).toHaveText(
      "Design your theme.Export it anywhere.",
    );
    await expect(band(page)).toContainText("Change it once. Every screen follows.");
    await expect(
      band(page).getByRole("radiogroup", { name: "Theme" }).getByRole("radio"),
    ).toHaveText(["Kolam", "Monsoon", "Mehendi"]);
    await expect(band(page).locator("[data-swatch]")).toHaveCount(4);
    await expect(band(page).getByRole("link", { name: "Open Studio" })).toBeVisible();
    await expect(band(page).getByRole("link", { name: "See Pro" })).toBeVisible();
  });

  test("recolours the swatches and the mock windows, and nothing outside the band", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    const kolam = {
      accent: await background(page, "accent"),
      bar: await chartBar(page).evaluate((el) => getComputedStyle(el).backgroundColor),
    };
    const outside = () =>
      page.locator("[data-slot=kolam-line]").evaluate((el) => getComputedStyle(el).stroke);
    const pageAccent = await outside();
    expect(kolam.accent).toBe(pageAccent);

    await band(page).getByRole("radio", { name: "Monsoon" }).click();
    await expect(band(page).getByRole("radio", { name: "Monsoon" })).toBeChecked();
    const monsoon = await background(page, "accent");
    expect(monsoon).not.toBe(kolam.accent);
    expect(await chartBar(page).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      monsoon,
    );
    expect(await outside()).toBe(pageAccent);

    await band(page).getByRole("radio", { name: "Mehendi" }).click();
    const mehendi = await background(page, "accent");
    expect(new Set([kolam.accent, monsoon, mehendi]).size).toBe(3);
  });

  test("cross-fades the colours over the base duration with motion allowed", async ({ page }) => {
    await page.goto(preview);
    // Collects the swatch's transitions as they start.
    await swatch(page, "accent").evaluate((el) => {
      const seen: [string, number][] = [];
      el.addEventListener("transitionrun", (event) => {
        const run = event as TransitionEvent;
        const animation = el
          .getAnimations()
          .find((a) => (a as CSSTransition).transitionProperty === run.propertyName);
        seen.push([run.propertyName, Number(animation?.effect?.getComputedTiming().duration)]);
      });
      Object.assign(window, { __fades: seen });
    });
    await band(page).getByRole("radio", { name: "Monsoon" }).click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __fades: unknown[] }).__fades))
      .toContainEqual(["background-color", 200]);
  });

  test("swaps the colours at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    await band(page).getByRole("radio", { name: "Monsoon" }).click();
    const running = await band(page)
      .locator("[data-studio-theme]")
      .evaluateAll((els) => els.flatMap((el) => el.getAnimations({ subtree: true })).length);
    expect(running).toBe(0);
  });

  test("routes Open Studio to the Studio page and See Pro to pricing", async ({ page }) => {
    await page.goto(preview);
    await expect(band(page).getByRole("link", { name: "Open Studio" })).toHaveAttribute(
      "href",
      "/studio",
    );
    await expect(band(page).getByRole("link", { name: "See Pro" })).toHaveAttribute(
      "href",
      "/pricing",
    );
  });
});
