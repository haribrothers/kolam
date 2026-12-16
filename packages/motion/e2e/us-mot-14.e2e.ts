import { type MotionScheme, tokens } from "@kolamui/tokens";
import { expect, type Locator, type Page, test } from "@playwright/test";

/** A duration token's value as the browser reports it: 200ms is "0.2s". */
const seconds = (value: string) => `${Number.parseFloat(value) / 1000}s`;
/** The four numbers of a cubic-bezier(), however it is written. */
const curve = (value: string) =>
  value
    .replace(/^cubic-bezier\(|\)$/g, "")
    .split(",")
    .map(Number);

/** The animation an element runs, as its computed timing. */
function timing(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      ease: style.animationTimingFunction,
      delay: style.animationDelay,
    };
  });
}

/** Chosen styles of an element at the first frame of its animation. */
function firstFrame(locator: Locator, properties: string[]) {
  return locator.evaluate((element, properties) => {
    const animation = window.runningAnimation(element);
    if (!animation) return null;
    animation.pause();
    animation.currentTime = Number(animation.effect?.getComputedTiming().delay ?? 0);
    const style = getComputedStyle(element);
    return Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]));
  }, properties);
}

/** The element's scale on every frame for a while, from the moment the page is ready. */
function scales(locator: Locator, ms = 1400) {
  return locator.evaluate(async (element, ms) => {
    const seen: number[] = [];
    const start = performance.now();
    while (performance.now() - start < ms) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      seen.push(new DOMMatrix(getComputedStyle(element).transform).a);
    }
    return seen;
  }, ms);
}

/**
 * The scale of each element on every frame from the moment it is in the page, for a while. The
 * recorder is installed before the page loads, so a slow machine can't miss the first frames.
 */
async function scalesFromMount(page: Page, url: string, testIds: string[], ms = 1400) {
  await page.addInitScript(
    ({ testIds, ms }) => {
      const seen: Record<string, { start: number; scales: number[] }> = {};
      (window as unknown as { __scales: typeof seen }).__scales = seen;
      const tick = () => {
        for (const id of testIds) {
          const element = document.querySelector(`[data-testid="${id}"]`);
          if (!element) continue;
          seen[id] ??= { start: performance.now(), scales: [] };
          const record = seen[id];
          if (performance.now() - record.start < ms) {
            record.scales.push(new DOMMatrix(getComputedStyle(element).transform).a);
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { testIds, ms },
  );
  await page.goto(url);
  await page.waitForFunction(
    ({ testIds, ms }) => {
      const seen = (window as unknown as { __scales?: Record<string, { start: number }> }).__scales;
      return testIds.every((id) => seen?.[id] && performance.now() - seen[id].start >= ms);
    },
    { testIds, ms },
  );
  return page.evaluate(
    (testIds) =>
      testIds.map(
        (id) =>
          (window as unknown as { __scales: Record<string, { scales: number[] }> }).__scales[id]
            ?.scales ?? [],
      ),
    testIds,
  );
}

function scripts(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") urls.push(request.url());
  });
  return urls;
}

const reducedFade = { name: "k-fade", duration: "0.12s" };

test.describe("US-MOT-14", () => {
  for (const scheme of ["standard", "expressive", "snappy"] as const satisfies MotionScheme[]) {
    test(`a custom preset plays its own keyframes with the ${scheme} scheme's duration and easing`, async ({
      page,
    }) => {
      await page.goto(`/?scene=custom-preset&scheme=${scheme}`);
      const values = tokens.motion.schemes[scheme];
      const played = await timing(page.getByTestId("drop-in"));
      expect(played.name).toBe("drop-in");
      expect(played.duration).toBe(seconds(values["duration-base"]));
      expect(curve(played.ease)).toEqual(curve(values["ease-enter"]));
      // The same timing as a built-in preset on the same tokens.
      const builtIn = await timing(page.getByTestId("fade-up"));
      expect({ duration: played.duration, ease: played.ease }).toEqual({
        duration: builtIn.duration,
        ease: builtIn.ease,
      });
      // The preset's own movement: it drops in from 16 px above while it fades in.
      expect(await firstFrame(page.getByTestId("drop-in"), ["opacity", "translate"])).toEqual({
        opacity: "0",
        translate: "0px -16px",
      });
    });
  }

  test("the schemes give it different timing, so it follows the one in use", async ({ page }) => {
    const durations: string[] = [];
    for (const scheme of ["standard", "expressive", "snappy"]) {
      await page.goto(`/?scene=custom-preset&scheme=${scheme}`);
      durations.push((await timing(page.getByTestId("drop-in"))).duration);
    }
    expect(durations).toEqual(["0.2s", "0.28s", "0.14s"]);
  });

  test("duration, ease and delay replace its timing, like a built-in preset's", async ({
    page,
  }) => {
    await page.goto("/?scene=custom-preset");
    const played = await timing(page.getByTestId("timed"));
    expect(played).toMatchObject({ name: "drop-in", duration: "0.48s", delay: "0.04s" });
    expect(curve(played.ease)).toEqual(curve(tokens.motion.schemes.standard["ease-standard"]));
  });

  test("a list staggers it, and the attribute alone plays it with no wrapper", async ({ page }) => {
    await page.goto("/?scene=custom-preset");
    const rows = await page.getByTestId("list").locator(":scope > *").all();
    expect(rows).toHaveLength(3);
    const delays = [];
    for (const row of rows) {
      const played = await timing(row);
      expect(played).toMatchObject({ name: "drop-in", duration: "0.2s" });
      delays.push(played.delay);
    }
    expect(delays).toEqual(["0s", "0.04s", "0.08s"]);
    expect(await timing(page.getByTestId("attribute"))).toMatchObject({
      name: "drop-in",
      duration: "0.2s",
    });
  });

  test("it ends as the element is: shown, in place", async ({ page }) => {
    await page.goto("/?scene=custom-preset");
    const element = page.getByTestId("drop-in");
    await expect
      .poll(() => element.evaluate((el) => el.getAnimations()[0]?.playState ?? "finished"))
      .toBe("finished");
    expect(
      await element.evaluate((el) => [
        getComputedStyle(el).opacity,
        // The filled last frame reports no offset as "0px".
        getComputedStyle(el).translate.replace(/^0px$/, "none"),
      ]),
    ).toEqual(["1", "none"]);
  });

  test.describe("with the system asking for reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a custom preset plays its declared reduced form: a fade at --duration-fast", async ({
      page,
    }) => {
      await page.goto("/?scene=custom-preset");
      for (const id of ["drop-in", "timed", "attribute"]) {
        expect(await timing(page.getByTestId(id)), id).toMatchObject(reducedFade);
      }
      for (const row of await page.getByTestId("list").locator(":scope > *").all()) {
        expect(await timing(row)).toMatchObject(reducedFade);
      }
      // A fade has no movement.
      expect(await firstFrame(page.getByTestId("drop-in"), ["opacity", "translate"])).toEqual({
        opacity: "0",
        translate: "none",
      });
    });

    test('"never" keeps the movement, and "always" inside it fades', async ({ page }) => {
      await page.goto("/?scene=custom-preset-config");
      expect(await timing(page.getByTestId("user"))).toMatchObject(reducedFade);
      expect(await timing(page.getByTestId("never"))).toMatchObject({
        name: "drop-in",
        duration: "0.2s",
      });
      expect(await timing(page.getByTestId("always-in-never"))).toMatchObject(reducedFade);
    });

    test('a preset defined with reduced "none" plays nothing and stays where it is', async ({
      page,
    }) => {
      const loaded = scripts(page);
      await page.goto("/?scene=custom-none");
      await expect(page.locator("[data-ready]")).toBeAttached();
      for (const id of ["nudge", "nudge-spring", "nudge-always", "nudge-spring-always"]) {
        const element = page.getByTestId(id);
        expect((await timing(element)).name, id).toBe("none");
        expect(
          await element.evaluate((el) => [
            el.getAnimations().length,
            getComputedStyle(el).opacity,
            getComputedStyle(el).translate,
            el.style.transform,
          ]),
          id,
        ).toEqual([0, "1", "none", ""]);
      }
      await page.waitForTimeout(300);
      // The spring never ran, so Motion never loaded.
      expect(loaded.filter((url) => url.includes("motion-library"))).toEqual([]);
    });

    test("a spring preset doesn't run: it fades in at its end state", async ({ page }) => {
      const loaded = scripts(page);
      await page.goto("/?scene=custom-spring");
      await expect(page.locator("[data-ready]")).toBeAttached();
      const wobble = page.getByTestId("wobble");
      expect(await timing(wobble)).toMatchObject(reducedFade);
      expect(
        await wobble.evaluate((el) => [getComputedStyle(el).scale, el.style.transform]),
      ).toEqual(["none", ""]);
      await page.waitForTimeout(300);
      expect(loaded.filter((url) => url.includes("motion-library"))).toEqual([]);
    });
  });

  test('MotionConfig reducedMotion="always" gives the reduced form whatever the system says', async ({
    page,
  }) => {
    await page.goto("/?scene=custom-preset-config");
    expect(await timing(page.getByTestId("user"))).toMatchObject({ name: "drop-in" });
    expect(await timing(page.getByTestId("always"))).toMatchObject(reducedFade);
    expect(await timing(page.getByTestId("always-in-never"))).toMatchObject(reducedFade);
    for (const row of await page.getByTestId("always-list").locator(":scope > *").all()) {
      expect(await timing(row)).toMatchObject(reducedFade);
    }
    // And a preset with reduced "none" plays nothing there, while it moves outside it.
    await page.goto("/?scene=custom-none");
    expect((await timing(page.getByTestId("nudge"))).name).toBe("nudge");
    expect((await timing(page.getByTestId("nudge-always"))).name).toBe("none");
  });

  test("a spring preset plays on --spring-bouncy like pop: from its start, past its size, then settled", async ({
    page,
  }) => {
    const [wobble = [], pop = []] = await scalesFromMount(page, "/?scene=custom-spring", [
      "wobble",
      "pop",
    ]);
    // It starts from scale 0.9 and has no fade of its own.
    expect(Math.min(...wobble)).toBeGreaterThan(0.89);
    expect(Math.min(...wobble)).toBeLessThan(0.96);
    // --spring-bouncy (400, 18) overshoots by about a fifth of the way travelled.
    const peak = Math.max(...wobble);
    expect(peak).toBeGreaterThan(1.01);
    expect(peak).toBeLessThan(1.035);
    expect(wobble.at(-1)).toBeCloseTo(1, 2);
    // pop travels four times as far on the same spring, so it overshoots four times as much.
    const popPeak = Math.max(...pop);
    expect((popPeak - 1) / (peak - 1)).toBeGreaterThan(2.5);
    expect((popPeak - 1) / (peak - 1)).toBeLessThan(5.5);
  });

  test("the spring follows the motion scheme: livelier in expressive, no real overshoot in calm", async ({
    page,
  }) => {
    const peaks: Record<string, number> = {};
    for (const scheme of ["standard", "expressive", "calm"]) {
      await page.goto(`/?scene=custom-spring&scheme=${scheme}`);
      const seen = await scales(page.getByTestId("wobble"));
      peaks[scheme] = Math.max(...seen);
      expect(seen.at(-1), scheme).toBeCloseTo(1, 2);
    }
    expect(peaks.expressive).toBeGreaterThan(peaks.standard as number);
    expect(peaks.expressive).toBeGreaterThan(1.02);
    expect(peaks.calm).toBeLessThan(1.006);
    expect(peaks.standard).toBeGreaterThan(1.01);
  });

  test("a spring preset loads Motion only when it plays, and a CSS preset never does", async ({
    page,
  }) => {
    const loaded = scripts(page);
    await page.goto("/?scene=custom-preset");
    await expect(page.locator("[data-ready]")).toBeAttached();
    await page.waitForTimeout(300);
    expect(loaded.filter((url) => url.includes("motion-library"))).toEqual([]);
    const library = page.waitForRequest((request) => request.url().includes("motion-library"));
    await page.goto("/?scene=custom-spring");
    await library;
  });
});
