import {
  holdAt,
  hydrated,
  loopOf,
  runningLoops,
  setTabHidden,
  styleOf,
} from "./support/home-motion";
import { expect, type Page, test } from "./support/test";

const hero = (page: Page) => page.locator("section[aria-labelledby=home-title]");
const ground = (page: Page) => hero(page).locator("[data-slot=hero-ground]");
const light = (page: Page) => ground(page).locator(".home-hero-light");
const silk = (page: Page) => ground(page).locator("[data-slot=hero-silk]");
const chips = (page: Page) => hero(page).locator("[data-slot=hero-chip]:visible");
const band = (page: Page) => page.locator("section[aria-labelledby=name-title]");
const scope = (page: Page) => band(page).locator("[data-slot=name-drawing]");
/** The drawing shown at this width: the full one on a wide screen, the cropped one on a phone. */
const drawing = (page: Page) => band(page).locator("[data-slot=kolam-drawing]:visible");
const dots = (page: Page) => drawing(page).locator("[data-slot=pulli] circle");
const lines = (page: Page) => drawing(page).locator("[data-slot=kolam-line]");

/** The 12 s cycle of the drawing, in milliseconds. */
const cycle = 12_000;

test.describe("US-SITE-02 hero background and the kolam name band", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("drifts a soft accent light over the still dot grid, and draws the silk on a canvas", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    expect(await loopOf(light(page))).toMatchObject({
      name: "home-light",
      duration: 26_000,
      iterations: Number.POSITIVE_INFINITY,
      direction: "alternate",
    });
    // The light moves with a transform alone: two moments of its lap sit in different places.
    await holdAt(ground(page), 0);
    const start = await styleOf(light(page), "translate");
    await holdAt(ground(page), 8_000);
    expect(await styleOf(light(page), "translate")).not.toBe(start);
    // The silk is drawn and keeps drifting while the hero is in view.
    await expect(silk(page)).toHaveAttribute("data-playing", "");
    const width = await silk(page).evaluate((el) => (el as HTMLCanvasElement).width);
    expect(width).toBeGreaterThan(0);
  });

  test("floats the four level chips, each bobbing at its own pace", async ({ page }) => {
    await page.goto("/");
    await expect(chips(page)).toHaveCount(4);
    const expected = [
      { text: "Weekly digest", duration: 9_000, delay: 0 },
      { text: "3 editing", duration: 10_000, delay: -3_000 },
      { text: "Changes saved", duration: 11_000, delay: -5_000 },
      { text: "$1,240.00", duration: 8_000, delay: -1_500 },
    ];
    for (const [index, chip] of expected.entries()) {
      const locator = chips(page).nth(index);
      await expect(locator).toContainText(chip.text);
      const loop = await loopOf(locator);
      expect(loop).toMatchObject({ name: "home-bob", iterations: Number.POSITIVE_INFINITY });
      expect(loop?.duration).toBeCloseTo(chip.duration, 0);
      expect(loop?.delay).toBeCloseTo(chip.delay, 0);
      expect(await styleOf(locator, "rotate")).toBe("none");
    }
    const first = chips(page).first();
    await holdAt(first, 0);
    expect(await styleOf(first, "translate")).toMatch(/^(none|0px)$/);
    await holdAt(first, 9_000);
    expect(await styleOf(first, "translate")).toBe("0px -8px");
  });

  test("tells the name's story beside the drawing", async ({ page }) => {
    await page.goto("/");
    await expect(band(page).getByRole("heading", { level: 2 })).toHaveText(
      "Dots first, then one line.",
    );
    await expect(band(page)).toContainText("Why it's called Kolam");
    await expect(band(page)).toContainText("A kolam is drawn at the doorstep each morning");
    const facts = band(page).locator("[data-slot=name-facts]");
    await expect(facts).toContainText("pulliThe dots: your colours, type, radius and spacing.");
    await expect(facts).toContainText("1 lineOne system that every component follows.");
    await expect(facts).toContainText("0 liftsNo one-off overrides to keep in sync.");
    const drawingBox = await drawing(page).boundingBox();
    const textBox = await band(page).getByRole("heading", { level: 2 }).boundingBox();
    expect(drawingBox?.x ?? 0).toBeLessThan(textBox?.x ?? 0);
    expect(drawingBox?.width).toBeCloseTo(440, -1);
  });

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
    expect(dotLoops.map((loop) => loop?.delay)).toEqual([0, 80, 160, 240, 320, 400, 480, 560, 640]);
    const lineLoops = await Promise.all(
      Array.from({ length: 7 }, (_, index) => loopOf(lines(page).nth(index))),
    );
    expect(lineLoops.map((loop) => loop?.name)).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((order) => `home-kolam-line-${order}`),
    );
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

    await holdAt(d, 0);
    expect(await styleOf(dots(page).first(), "opacity")).toBe("0");
    expect(await offset(0)).toBe(1);
    expect(await styleOf(guide, "opacity")).toBe("0");
    expect(await styleOf(button, "opacity")).toBe("0");

    await holdAt(d, 3_500);
    expect(await offset(0)).toBeGreaterThan(0);
    expect(await offset(0)).toBeLessThan(1);

    await holdAt(d, 7_600);
    for (const index of [0, 3, 6]) expect(await offset(index)).toBeCloseTo(0, 3);
    expect(await styleOf(guide, "opacity")).toBe("1");

    await holdAt(d, 9_800);
    expect(Number(await styleOf(group, "opacity"))).toBeCloseTo(0.22, 2);
    expect(await styleOf(outline, "stroke-dashoffset")).toBe("0px");
    expect(await styleOf(button, "opacity")).toBe("1");

    await holdAt(d, cycle - 1);
    expect(Number(await styleOf(group, "opacity"))).toBeLessThan(0.01);
    expect(Number(await styleOf(button, "opacity"))).toBeLessThan(0.01);
  });

  test("holds the background still, the chips level and the drawing finished with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    expect(await runningLoops(hero(page))).toBe(0);
    expect(await runningLoops(band(page))).toBe(0);
    await expect(silk(page)).not.toHaveAttribute("data-playing", "");
    for (const index of [0, 6]) {
      expect(await styleOf(lines(page).nth(index), "stroke-dashoffset")).toBe("0px");
    }
    const d = drawing(page);
    for (const slot of ["kolam-lines", "kolam-guide", "kolam-button"]) {
      expect(await styleOf(d.locator(`[data-slot=${slot}]`).first(), "opacity")).toBe("1");
    }
    await expect(chips(page)).toHaveCount(4);
    const box = await chips(page).first().boundingBox();
    await page.waitForTimeout(1_000);
    expect(await chips(page).first().boundingBox()).toEqual(box);
  });

  test("pauses the hero and the drawing off screen or with the tab hidden", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(hero(page)).toHaveAttribute("data-home-motion", "running");
    await expect(silk(page)).toHaveAttribute("data-playing", "");

    await band(page).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 400));
    await expect(scope(page)).toHaveAttribute("data-home-motion", "running");
    await expect(hero(page)).toHaveAttribute("data-home-motion", "paused");
    await expect(silk(page)).not.toHaveAttribute("data-playing", "");
    expect(await styleOf(light(page), "animation-play-state")).toBe("paused");

    await setTabHidden(page, true);
    await expect(scope(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(lines(page).first(), "animation-play-state")).toBe("paused");
    await setTabHidden(page, false);
    await expect(scope(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(lines(page).first(), "animation-play-state")).toBe("running");
  });

  test("hides the chips and stacks the band with the cropped drawing first on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(chips(page)).toHaveCount(0);
    await expect(drawing(page)).toHaveCount(1);
    await expect(drawing(page)).toHaveAttribute("viewBox", "40 40 360 360");
    const drawingBox = await drawing(page).boundingBox();
    const textBox = await band(page).getByRole("heading", { level: 2 }).boundingBox();
    expect((drawingBox?.y ?? 0) + (drawingBox?.height ?? 0)).toBeLessThanOrEqual(textBox?.y ?? 0);
    expect(drawingBox?.width ?? 0).toBeLessThanOrEqual(390 - 32);
  });

  test("keeps the background, chips and drawing out of the accessibility tree", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(ground(page)).toHaveAttribute("aria-hidden", "true");
    await expect(scope(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("switch", { name: "Weekly digest" })).toHaveCount(0);
    const tree = await page.locator("main").ariaSnapshot();
    expect(tree).not.toContain("Weekly digest");
    expect(tree).not.toContain("Changes saved");
    expect(tree).not.toContain("pulli 3");
    expect(tree).toContain("Dots first, then one line.");
  });

  test("draws the kolam once, in the name band, and no mark on the section dividers", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("main [data-slot=kolam-drawing]:visible")).toHaveCount(1);
    await expect(hero(page).locator("[data-slot=kolam-drawing]")).toHaveCount(0);
  });

  test("leaves the headline as the largest paint, with the grid and drawing shown without JavaScript", async ({
    page,
  }) => {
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
    const scripted = await page.context().newPage();
    await scripted.route("**/_next/static/**/*.js", (route) => route.abort());
    await scripted.goto("/", { waitUntil: "load" });
    await expect(scripted.locator(".home-hero-grid")).toBeVisible();
    expect(
      await loopOf(scripted.locator("[data-slot=pulli] circle:visible").first()),
    ).toMatchObject({ name: "home-kolam-dot" });
  });

  test("never holds the main thread for 50 ms while the silk drifts", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    const longest = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let worst = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) worst = Math.max(worst, entry.duration);
          }).observe({ type: "longtask" });
          setTimeout(() => resolve(worst), 3_000);
        }),
    );
    expect(longest).toBeLessThan(50);
  });

  test("draws the grid and lines from the dark tokens in dark mode", async ({ page }) => {
    const cover = () => styleOf(ground(page).locator(".home-hero-stencil"), "background-image");
    await page.goto("/");
    const light = await cover();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect.poll(cover).not.toBe(light);
  });
});
