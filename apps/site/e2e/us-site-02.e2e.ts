import { expect, type Page, test } from "@playwright/test";
import {
  holdAt,
  hydrated,
  loopOf,
  runningLoops,
  setTabHidden,
  styleOf,
} from "./support/home-motion";

const hero = (page: Page) => page.locator("section[aria-labelledby=home-title]");
const canvas = (page: Page) => page.locator("[data-slot=hero-canvas]");
/** The drawing shown at this width: the full one on a wide screen, the cropped one on a phone. */
const drawing = (page: Page) => canvas(page).locator("[data-slot=kolam-drawing]:visible");
const dots = (page: Page) => drawing(page).locator("[data-slot=pulli] circle");
const lines = (page: Page) => drawing(page).locator("[data-slot=kolam-line]");
const chips = (page: Page) => canvas(page).locator("[data-slot=hero-chip]:visible");

/** The 12 s cycle of the drawing, in milliseconds. */
const cycle = 12_000;

test.describe("US-SITE-02 hero kolam drawing", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("loops the drawing every 12 seconds: nine dots pop in, then seven strokes trace", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(dots(page)).toHaveCount(9);
    await expect(lines(page)).toHaveCount(7);
    const dotLoops = await Promise.all(
      Array.from({ length: 9 }, (_, index) => loopOf(dots(page).nth(index))),
    );
    for (const loop of dotLoops) {
      expect(loop).toMatchObject({
        name: "home-kolam-dot",
        duration: cycle,
        iterations: Number.POSITIVE_INFINITY,
      });
    }
    // One dot after another, 80 ms apart.
    expect(dotLoops.map((loop) => loop?.delay)).toEqual([0, 80, 160, 240, 320, 400, 480, 560, 640]);
    const lineLoops = await Promise.all(
      Array.from({ length: 7 }, (_, index) => loopOf(lines(page).nth(index))),
    );
    expect(lineLoops.map((loop) => loop?.name)).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((order) => `home-kolam-line-${order}`),
    );
    for (const loop of lineLoops) expect(loop).toMatchObject({ duration: cycle, delay: 0 });
  });

  test("starts each cycle empty, then shows the dots, the line, the guides and the button in turn", async ({
    page,
  }) => {
    await page.goto("/");
    const d = drawing(page);
    const guide = d.locator("[data-slot=kolam-guide]");
    const group = d.locator("[data-slot=kolam-lines]");
    const outline = d.locator("[data-slot=kolam-outline]");
    const button = d.locator("[data-slot=kolam-button]");
    const offset = async (index: number) =>
      Number.parseFloat(await styleOf(lines(page).nth(index), "stroke-dashoffset"));

    // The start: nothing but the grid.
    await holdAt(d, 0);
    expect(await styleOf(dots(page).first(), "opacity")).toBe("0");
    for (const index of [0, 3, 6]) expect(await offset(index)).toBe(1);
    expect(await styleOf(guide, "opacity")).toBe("0");
    expect(await offset(0)).toBe(1);
    expect(await styleOf(outline, "stroke-dashoffset")).toBe("1px");
    expect(await styleOf(button, "opacity")).toBe("0");

    // 1.1 s in: every dot is there, no stroke has started.
    await holdAt(d, 1_100);
    expect(await styleOf(dots(page).last(), "opacity")).toBe("1");
    expect(await offset(0)).toBe(1);

    // 3.5 s in: the first strokes are part drawn, the last is on its way.
    await holdAt(d, 3_500);
    expect(await offset(0)).toBeGreaterThan(0);
    expect(await offset(0)).toBeLessThan(1);
    expect(await offset(0)).toBeLessThan(await offset(1));
    expect(await offset(1)).toBeLessThan(await offset(6));

    // 7 s in: the kolam is whole at full strength and the guides measure it.
    await holdAt(d, 7_000);
    for (const index of [0, 1, 2]) expect(await offset(index)).toBeCloseTo(0, 3);
    expect(await styleOf(group, "opacity")).toBe("1");
    expect(await styleOf(guide, "opacity")).toBe("1");
    expect(await styleOf(button, "opacity")).toBe("0");

    // 7.6 s in: the last stroke has closed.
    await holdAt(d, 7_600);
    for (const index of [3, 4, 5, 6]) expect(await offset(index)).toBeCloseTo(0, 3);

    // 9.8 s in: the line has dimmed, the outline is drawn and the button has popped in.
    await holdAt(d, 9_800);
    expect(Number(await styleOf(group, "opacity"))).toBeCloseTo(0.22, 2);
    expect(await styleOf(outline, "stroke-dashoffset")).toBe("0px");
    expect(await styleOf(button, "opacity")).toBe("1");
    expect(await styleOf(dots(page).first(), "opacity")).toBe("1");

    // The end: everything has faded, ready for the next cycle.
    await holdAt(d, cycle - 1);
    expect(Number(await styleOf(group, "opacity"))).toBeLessThan(0.01);
    expect(Number(await styleOf(button, "opacity"))).toBeLessThan(0.01);
    expect(Number(await styleOf(guide, "opacity"))).toBeLessThan(0.01);
    expect(Number(await styleOf(dots(page).first(), "opacity"))).toBeLessThan(0.01);
  });

  test("draws the stroke under own. once, and the ribbon behind the hero every 30 seconds", async ({
    page,
  }) => {
    await page.goto("/");
    const underline = hero(page).locator("[data-slot=hero-underline]");
    // Read at once, while the stroke is still being drawn.
    expect(await loopOf(underline)).toMatchObject({
      name: "home-draw",
      duration: 1200,
      delay: 400,
      iterations: 1,
    });
    await expect
      .poll(() => styleOf(underline, "stroke-dashoffset"), { timeout: 5_000 })
      .toBe("0px");
    const ribbon = hero(page).locator("[data-slot=hero-ribbon]:visible");
    expect(await loopOf(ribbon)).toMatchObject({
      name: "home-ribbon",
      duration: 30_000,
      iterations: Number.POSITIVE_INFINITY,
    });
    // It starts undrawn at full strength, is whole from 21 s, and fades as the lap goes on.
    await holdAt(hero(page), 0);
    expect(await styleOf(ribbon, "stroke-dashoffset")).toBe("1px");
    expect(await styleOf(ribbon, "opacity")).toBe("1");
    await holdAt(hero(page), 8_000);
    const drawn = Number.parseFloat(await styleOf(ribbon, "stroke-dashoffset"));
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(1);
    expect(Number(await styleOf(ribbon, "opacity"))).toBeGreaterThan(0.5);
    await holdAt(hero(page), 24_000);
    expect(await styleOf(ribbon, "stroke-dashoffset")).toBe("0px");
    expect(Number(await styleOf(ribbon, "opacity"))).toBeLessThan(0.5);
  });

  test("floats the four chips, each bobbing at its own pace and tilt", async ({ page }) => {
    await page.goto("/");
    await expect(chips(page)).toHaveCount(4);
    const expected = [
      { text: "Weekly digest", duration: 9_000, delay: 0, tilt: "-2deg" },
      { text: "Changes saved", duration: 11_000, delay: -3_000, tilt: "2deg" },
      { text: "3 editing", duration: 10_000, delay: -5_000, tilt: "1deg" },
      { text: "$1,240.00", duration: 8_000, delay: -2_000, tilt: "-1deg" },
    ];
    for (const [index, chip] of expected.entries()) {
      const locator = chips(page).nth(index);
      await expect(locator).toContainText(chip.text);
      const loop = await loopOf(locator);
      expect(loop).toMatchObject({ name: "home-bob", iterations: Number.POSITIVE_INFINITY });
      expect(loop?.duration).toBeCloseTo(chip.duration, 0);
      expect(loop?.delay).toBeCloseTo(chip.delay, 0);
      expect(await styleOf(locator, "rotate")).toBe(chip.tilt);
    }
    // Half-way through a bob a chip has risen 7 px; at the start it rests.
    const first = chips(page).first();
    await holdAt(first, 0);
    expect(await styleOf(first, "translate")).toMatch(/^(none|0px)$/);
    await holdAt(first, 4_500);
    expect(await styleOf(first, "translate")).toBe("0px -7px");
  });

  test("shows the finished drawing, level chips and no movement with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    expect(await runningLoops(hero(page))).toBe(0);
    for (const index of [0, 6]) {
      expect(await styleOf(lines(page).nth(index), "stroke-dashoffset")).toBe("0px");
    }
    const d = drawing(page);
    for (const slot of ["kolam-lines", "kolam-guide", "kolam-button"]) {
      expect(await styleOf(d.locator(`[data-slot=${slot}]`).first(), "opacity")).toBe("1");
    }
    expect(await styleOf(dots(page).first(), "opacity")).toBe("1");
    expect(await styleOf(d.locator("[data-slot=kolam-outline]"), "stroke-dashoffset")).toBe("0px");
    expect(
      await styleOf(hero(page).locator("[data-slot=hero-underline]"), "stroke-dashoffset"),
    ).toBe("0px");
    expect(
      await styleOf(hero(page).locator("[data-slot=hero-ribbon]:visible"), "stroke-dashoffset"),
    ).toBe("0px");
    await expect(chips(page)).toHaveCount(4);
    for (const index of [0, 1, 2, 3]) {
      await expect(chips(page).nth(index)).toBeVisible();
      expect(await styleOf(chips(page).nth(index), "rotate")).toBe("none");
    }
    const box = await chips(page).first().boundingBox();
    await page.waitForTimeout(1_000);
    expect(await chips(page).first().boundingBox()).toEqual(box);
  });

  test("pauses every loop while the hero is off screen or the tab is hidden", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(hero(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(dots(page).first(), "animation-play-state")).toBe("running");

    await page.locator("footer").scrollIntoViewIfNeeded();
    await expect(hero(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(dots(page).first(), "animation-play-state")).toBe("paused");
    expect(await styleOf(chips(page).first(), "animation-play-state")).toBe("paused");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(hero(page)).toHaveAttribute("data-home-motion", "running");

    await setTabHidden(page, true);
    await expect(hero(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(lines(page).first(), "animation-play-state")).toBe("paused");
    await setTabHidden(page, false);
    await expect(hero(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(lines(page).first(), "animation-play-state")).toBe("running");
  });

  test("plays the drawing without JavaScript", async ({ page }) => {
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/");
    expect(await loopOf(dots(page).first())).toMatchObject({
      name: "home-kolam-dot",
      state: "running",
    });
    await expect(chips(page)).toHaveCount(4);
  });

  test("shows the cropped drawing with only Changes saved and Paid on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(chips(page)).toHaveCount(2);
    await expect(chips(page).nth(0)).toContainText("Changes saved");
    await expect(chips(page).nth(1)).toContainText("$1,240.00");
    await expect(drawing(page)).toHaveCount(1);
    await expect(drawing(page)).toHaveAttribute("viewBox", "40 40 360 360");
    await expect(drawing(page).locator("[data-slot=kolam-guide]")).toHaveCount(0);
    await expect(dots(page)).toHaveCount(9);
    expect(await loopOf(lines(page).first())).toMatchObject({
      name: "home-kolam-line-1",
      duration: cycle,
    });
  });

  test("is skipped by screen readers and takes no focus", async ({ page }) => {
    await page.goto("/");
    await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("switch", { name: "Weekly digest" })).toHaveCount(0);
    const tree = await page.locator("main").ariaSnapshot();
    expect(tree).not.toContain("Weekly digest");
    expect(tree).not.toContain("Changes saved");
    expect(tree).not.toContain("pulli");
    const focusable = await canvas(page).evaluate((el) => {
      const switchControl = el.querySelector<HTMLElement>("[role=switch]");
      switchControl?.focus();
      return document.activeElement === switchControl;
    });
    expect(focusable).toBe(false);
  });

  test("leaves the headline as the largest paint", async ({ page }) => {
    await page.goto("/");
    const lcp = await page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries() as (PerformanceEntry & { element?: Element })[];
            const last = entries.at(-1);
            resolve(last?.element?.closest("h1") ? "h1" : (last?.element?.tagName ?? ""));
          }).observe({ type: "largest-contentful-paint", buffered: true });
        }),
    );
    expect(lcp).toBe("h1");
  });
});
