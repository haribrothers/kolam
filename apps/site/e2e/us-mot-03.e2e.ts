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

const marquee = (page: Page) => page.locator("[data-slot=marquee]");

/** Animations still running on the page. */
const moving = (page: Page) =>
  page.evaluate(
    () => document.getAnimations().filter((animation) => animation.playState === "running").length,
  );

/** The pointer moves over the card, and the glow stays centred where it shows. */
async function expectStillGlow(page: Page) {
  const card = page.locator("[data-slot=spotlight-card]");
  await expect(card).toHaveAttribute("data-still", "");
  const box = await card.boundingBox();
  if (!box) throw new Error("no card");
  await page.mouse.move(box.x + 30, box.y + 20);
  await page.mouse.move(box.x + 60, box.y + 40);
  expect(await card.evaluate((el) => el.style.getPropertyValue("--k-x"))).toBe("");
  // Centred: the browser writes "circle at 50% 50%" as plain "circle".
  expect(await card.evaluate((el) => getComputedStyle(el, "::before").backgroundImage)).toMatch(
    /^radial-gradient\(circle,/,
  );
}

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

  test("a marquee inside MotionConfig always holds its still frame", async ({ page }) => {
    await configure(page, "always");
    await page.goto("/preview/marquee");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect(marquee(page)).toHaveAttribute("data-still", "");
    await page.waitForTimeout(300);
    expect(await moving(page)).toBe(0);
  });

  test("a spotlight card inside MotionConfig always stops following the pointer", async ({
    page,
  }) => {
    await configure(page, "always");
    await page.goto("/preview/spotlight-card");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expectStillGlow(page);
  });

  test.describe("with the system asking for reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a marquee stops on its still frame", async ({ page }) => {
      await page.goto("/preview/marquee");
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect(marquee(page)).toHaveAttribute("data-still", "");
      const before = await marquee(page).locator("> div").first().boundingBox();
      await page.waitForTimeout(500);
      expect(await moving(page)).toBe(0);
      expect(await marquee(page).locator("> div").first().boundingBox()).toEqual(before);
    });

    test("a spotlight card stops following the pointer and shows a still frame", async ({
      page,
    }) => {
      await page.goto("/preview/spotlight-card");
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expectStillGlow(page);
    });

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
