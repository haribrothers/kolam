import { expect, type Page, test } from "@playwright/test";

const canvas = (page: Page) => page.locator("[data-slot=hero-canvas]");
const line = (page: Page) => page.locator("[data-slot=kolam-line]");

/** Records every CSS transition the page runs: target slot, property and timing. */
function recordTransitions() {
  const seen: { slot: string; property: string; duration: number; delay: number }[] = [];
  const known = new Set<Animation>();
  const sample = () => {
    for (const animation of document.getAnimations()) {
      if (known.has(animation) || !("transitionProperty" in animation)) continue;
      known.add(animation);
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target as Element | null;
      const timing = effect?.getComputedTiming();
      seen.push({
        slot: target?.getAttribute("data-slot") ?? target?.tagName.toLowerCase() ?? "",
        property: String((animation as CSSTransition).transitionProperty),
        duration: Number(timing?.duration) || 0,
        delay: Number(effect?.getTiming().delay) || 0,
      });
    }
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
  Object.assign(window, { __transitions: () => seen });
}

type Seen = { slot: string; property: string; duration: number; delay: number };
const transitions = (page: Page) =>
  page.evaluate(() => (window as unknown as { __transitions: () => Seen[] }).__transitions());

test.describe("US-SITE-02 hero kolam drawing", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("traces one continuous line around the 3 × 3 pulli grid over the trace duration, once", async ({
    page,
  }) => {
    await page.addInitScript(recordTransitions);
    await page.goto("/");
    await expect(canvas(page).locator("[data-slot=pulli] circle")).toHaveCount(9);
    // One path, one move: a single unbroken line.
    expect((await line(page).getAttribute("d"))?.match(/M/g)).toHaveLength(1);
    await expect(canvas(page)).toHaveAttribute("data-trace", "done", { timeout: 5_000 });
    const traced = (await transitions(page)).filter((t) => t.slot === "kolam-line");
    expect(traced).toEqual([
      expect.objectContaining({ property: "stroke-dashoffset", duration: 1200 }),
    ]);
    // Scrolling away and back doesn't draw it again.
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, -3000);
    await page.waitForTimeout(600);
    expect((await transitions(page)).filter((t) => t.slot === "kolam-line")).toHaveLength(1);
    expect(await line(page).evaluate((el) => getComputedStyle(el).strokeDashoffset)).toBe("0px");
  });

  test("waits until the canvas scrolls into view before it traces", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 420 });
    await page.goto("/");
    await page.waitForTimeout(800);
    await expect(canvas(page)).toHaveAttribute("data-trace", "pending");
    await canvas(page).scrollIntoViewIfNeeded();
    await expect(canvas(page)).toHaveAttribute("data-trace", /tracing|done/);
  });

  test("fades the four chips up with a 30 ms stagger, then they stay still", async ({ page }) => {
    await page.addInitScript(recordTransitions);
    await page.goto("/");
    const chips = canvas(page).locator("[data-slot=hero-chip]");
    await expect(chips).toHaveCount(4);
    for (const text of ["Weekly digest", "Changes saved", "3 editing", "$1,240.00"]) {
      await expect(chips.filter({ hasText: text })).toBeVisible();
    }
    await expect(canvas(page)).toHaveAttribute("data-trace", "done", { timeout: 5_000 });
    const delays = (await transitions(page))
      .filter((t) => t.slot === "hero-chip" && t.property === "opacity")
      .map((t) => t.delay)
      .sort((a, b) => a - b);
    expect(delays).toEqual([0, 30, 60, 90]);
    expect(await chips.first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    expect(await chips.first().evaluate((el) => el.getAnimations().length)).toBe(0);
  });

  test("shows the finished drawing and chips at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(recordTransitions);
    // Even before the page's scripts run.
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/");
    expect(await line(page).evaluate((el) => getComputedStyle(el).strokeDashoffset)).toBe("0px");
    await page.unrouteAll();
    await page.goto("/");
    await expect(canvas(page)).toHaveAttribute("data-trace", "done");
    await page.waitForTimeout(500);
    const chips = canvas(page).locator("[data-slot=hero-chip]");
    for (const opacity of await chips.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).opacity),
    )) {
      expect(opacity).toBe("1");
    }
    expect(await transitions(page)).toEqual([]);
  });

  test("shows only Changes saved and Paid on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const visible = canvas(page).locator("[data-slot=hero-chip]:visible");
    await expect(visible).toHaveCount(2);
    await expect(visible.nth(0)).toContainText("Changes saved");
    await expect(visible.nth(1)).toContainText("$1,240.00");
  });

  test("is skipped by screen readers and takes no focus", async ({ page }) => {
    await page.goto("/");
    await expect(canvas(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("switch", { name: "Weekly digest" })).toHaveCount(0);
    const tree = await page.locator("main").ariaSnapshot();
    expect(tree).not.toContain("Weekly digest");
    expect(tree).not.toContain("Changes saved");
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

  test("finishes at once when the tab is hidden during the trace", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 420 });
    await page.goto("/");
    await page.waitForTimeout(500);
    await canvas(page).scrollIntoViewIfNeeded();
    await expect(canvas(page)).toHaveAttribute("data-trace", "tracing");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(canvas(page)).toHaveAttribute("data-trace", "done", { timeout: 200 });
    expect(await line(page).evaluate((el) => getComputedStyle(el).strokeDashoffset)).toBe("0px");
  });
});
