import { expect, type Page, test } from "@playwright/test";

// Components follow data-reduced-motion, which MotionConfig writes, as well as the system setting:
// "always" reduces motion whatever the system says, "never" ignores the system setting, and
// "always" wins over "never".

type Setting = "always" | "never";

/** Puts data-reduced-motion on the whole page before the app starts, as a MotionConfig would. */
const configure = (page: Page, setting: Setting) =>
  page.addInitScript((value) => {
    // The script can run before the page has its root element.
    const mark = () => document.documentElement?.setAttribute("data-reduced-motion", value);
    if (document.documentElement) return mark();
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return;
      mark();
      observer.disconnect();
    }).observe(document, { childList: true });
  }, setting);

/** How long one turn of the first spinner takes, in seconds. */
const turn = (page: Page) =>
  page
    .getByTestId("spinner-sizes")
    .locator("svg")
    .first()
    .evaluate((icon) => Number.parseFloat(getComputedStyle(icon).animationDuration));

const setOn = (page: Page, selector: string, setting: Setting) =>
  page
    .locator(selector)
    .evaluate((el, value) => el.setAttribute("data-reduced-motion", value), setting);

test.describe("US-MOT-03", () => {
  test("a spinner keeps turning at one third speed when motion is reduced, however it is reduced", async ({
    page,
  }) => {
    await page.goto("/preview/spinner");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const normal = await turn(page);
    expect(normal).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await turn(page)).toBeCloseTo(normal * 3, 5);

    // "never" ignores the system setting.
    await setOn(page, "main", "never");
    expect(await turn(page)).toBeCloseTo(normal, 5);

    // "always" reduces motion when the system doesn't ask for it, and wins over "never".
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await turn(page)).toBeCloseTo(normal, 5);
    await setOn(page, "body", "always");
    expect(await turn(page)).toBeCloseTo(normal * 3, 5);
  });

  test("a carousel inside MotionConfig always never starts its autoplay", async ({ page }) => {
    await configure(page, "always");
    await page.goto("/preview/carousel");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const region = page.getByRole("region", { name: "Highlights" });
    await expect(region.getByRole("button", { name: "Play slides" })).toBeVisible();
    await page.waitForTimeout(3500);
    await expect(region.locator("[aria-live]")).toHaveText("Slide 1 of 4");
  });

  test.describe("with the system asking for reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a carousel inside MotionConfig never plays its autoplay", async ({ page }) => {
      await configure(page, "never");
      await page.goto("/preview/carousel");
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const region = page.getByRole("region", { name: "Highlights" });
      await expect(region.getByRole("button", { name: "Pause slides" })).toBeVisible();
      await expect(region.locator("[aria-live]")).toHaveText("Slide 2 of 4", { timeout: 5000 });
    });
  });
});
