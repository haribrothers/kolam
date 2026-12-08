import { expect, type Page, test } from "@playwright/test";
import { hydrated, loopOf, setTabHidden } from "./support/home-motion";

// The band is held back until phase 5, so its behaviour is tested on the staging-only preview of
// the homepage with every phase shipped.
const preview = "/system/home-preview";
const band = (page: Page) => page.locator("[data-slot=studio-band]");
const windows = (page: Page) => band(page).locator("[data-slot=studio-windows]");
const swatch = (page: Page, token: string) => band(page).locator(`[data-swatch=${token}]`);
const background = (page: Page, token: string) =>
  swatch(page, token).evaluate((el) => getComputedStyle(el).backgroundColor);
/** The chart's last bar, drawn in the theme's accent. */
const chartBar = (page: Page) => windows(page).locator("[data-slot=sketch-chart] span").last();
const theme = (page: Page) => windows(page).getAttribute("data-studio-theme");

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
      "Design your theme. Export it anywhere.",
    );
    await expect(band(page)).toContainText("Change it once. Every screen follows.");
    await expect(
      band(page).getByRole("radiogroup", { name: "Theme" }).getByRole("radio"),
    ).toHaveText(["Kolam", "Monsoon", "Mehendi"]);
    await expect(band(page).locator("[data-swatch]")).toHaveCount(4);
    await expect(band(page).getByRole("link", { name: "Open Studio" })).toBeVisible();
    await expect(band(page).getByRole("link", { name: "See Pro" })).toBeVisible();
    await expect(windows(page).locator("[data-slot=mock-window]:visible")).toHaveCount(3);
  });

  test("recolours the swatches and the mock windows, and nothing outside the band", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    await hydrated(page);
    const kolam = {
      accent: await background(page, "accent"),
      bar: await chartBar(page).evaluate((el) => getComputedStyle(el).backgroundColor),
    };
    const outside = () =>
      page
        .locator("[data-slot=kolam-line]")
        .first()
        .evaluate((el) => getComputedStyle(el).stroke);
    const pageAccent = await outside();
    expect(kolam.accent).toBe(pageAccent);
    expect(kolam.bar).toBe(kolam.accent);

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

  test("steps through Kolam, Monsoon and Mehendi by itself, four seconds each, until a theme is picked", async ({
    page,
  }) => {
    await page.goto(preview);
    await hydrated(page);
    // Off screen it waits on Kolam.
    await expect(band(page)).not.toHaveAttribute("data-cycling", "");
    expect(await theme(page)).toBe("kolam");

    await band(page).scrollIntoViewIfNeeded();
    await expect(band(page)).toHaveAttribute("data-cycling", "");
    const started = Date.now();
    await expect(windows(page)).toHaveAttribute("data-studio-theme", "monsoon", { timeout: 6_000 });
    const firstStep = Date.now() - started;
    expect(firstStep).toBeGreaterThan(3_000);
    await expect(band(page).getByRole("radio", { name: "Monsoon" })).toBeChecked();
    await expect(windows(page)).toHaveAttribute("data-studio-theme", "mehendi", { timeout: 6_000 });
    await expect(windows(page)).toHaveAttribute("data-studio-theme", "kolam", { timeout: 6_000 });

    // Picking a theme stops the cycle and keeps the choice.
    await band(page).getByRole("radio", { name: "Mehendi" }).click();
    await expect(band(page)).not.toHaveAttribute("data-cycling", "");
    await page.waitForTimeout(4_600);
    expect(await theme(page)).toBe("mehendi");
  });

  test("waits while the band is off screen or the tab is hidden", async ({ page }) => {
    await page.goto(preview);
    await hydrated(page);
    await band(page).scrollIntoViewIfNeeded();
    await expect(band(page)).toHaveAttribute("data-cycling", "");
    await setTabHidden(page, true);
    await expect(band(page)).not.toHaveAttribute("data-cycling", "");
    const held = await theme(page);
    await page.waitForTimeout(4_600);
    expect(await theme(page)).toBe(held);
    await setTabHidden(page, false);
    await expect(band(page)).toHaveAttribute("data-cycling", "");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(band(page)).not.toHaveAttribute("data-cycling", "");
    await expect(band(page)).toHaveAttribute("data-home-motion", "paused");
  });

  test("bobs the three windows at their own pace", async ({ page }) => {
    await page.goto(preview);
    await band(page).scrollIntoViewIfNeeded();
    const floats = windows(page).locator(".home-bob");
    await expect(floats).toHaveCount(3);
    const loops = await Promise.all([0, 1, 2].map((index) => loopOf(floats.nth(index))));
    expect(loops.map((loop) => loop?.name)).toEqual(["home-bob", "home-bob", "home-bob"]);
    expect(loops.map((loop) => Math.round(loop?.duration ?? 0))).toEqual([12_000, 10_000, 11_000]);
    expect(loops.map((loop) => Math.round(loop?.delay ?? 1) || 0)).toEqual([0, -4_000, -7_000]);
  });

  test("cross-fades the colours with motion allowed", async ({ page }) => {
    await page.goto(preview);
    await hydrated(page);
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
    // A little under half a loop cycle: 720 ms.
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __fades: unknown[] }).__fades))
      .toContainEqual(["background-color", expect.closeTo(720, 0)]);
  });

  test("stays on one theme and swaps colours at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    await hydrated(page);
    await band(page).scrollIntoViewIfNeeded();
    await expect(band(page)).not.toHaveAttribute("data-cycling", "");
    await page.waitForTimeout(4_600);
    expect(await theme(page)).toBe("kolam");
    await band(page).getByRole("radio", { name: "Monsoon" }).click();
    await expect(windows(page)).toHaveAttribute("data-studio-theme", "monsoon");
    // Nothing that takes the theme's colours is still changing.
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

  test("stacks the copy, the windows, the swatches and the buttons on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    const tops = await Promise.all(
      [
        band(page).getByRole("radiogroup", { name: "Theme" }),
        windows(page),
        band(page).locator("[data-swatch]").first(),
        band(page).getByRole("link", { name: "Open Studio" }),
      ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(4);
    await expect(windows(page).locator("[data-slot=mock-window]:visible")).toHaveCount(2);
  });
});
