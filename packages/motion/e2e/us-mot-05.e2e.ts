import { expect, type Locator, test } from "@playwright/test";

const enter = "cubic-bezier(0, 0, 0.2, 1)";
const standard = "cubic-bezier(0.2, 0, 0, 1)";
const inOut = "cubic-bezier(0.4, 0, 0.2, 1)";

/** The animation an element runs, as its computed timing. */
function timing(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      ease: style.animationTimingFunction,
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

test.describe("US-MOT-05", () => {
  test("the Enter presets play with their own movement and timing", async ({ page }) => {
    await page.goto("/?scene=css-presets");
    const expected: Record<string, { name: string; duration: string; ease: string }> = {
      fade: { name: "k-fade", duration: "0.2s", ease: enter },
      "fade-up": { name: "k-fade-up", duration: "0.2s", ease: enter },
      "slide-in-right": { name: "k-slide-in-right", duration: "0.32s", ease: enter },
      "scale-in": { name: "k-scale-in", duration: "0.2s", ease: enter },
      "blur-in": { name: "k-blur-in", duration: "0.32s", ease: enter },
    };
    for (const [preset, value] of Object.entries(expected)) {
      expect(await timing(page.getByTestId(preset)), preset).toEqual(value);
    }
    expect(await firstFrame(page.getByTestId("fade"), ["opacity"])).toEqual({ opacity: "0" });
    expect(await firstFrame(page.getByTestId("fade-up"), ["opacity", "translate"])).toEqual({
      opacity: "0",
      translate: "0px 12px",
    });
    // From the right edge: a whole width to the right.
    expect(await firstFrame(page.getByTestId("slide-in-right"), ["translate"])).toEqual({
      translate: "100%",
    });
    expect(await firstFrame(page.getByTestId("scale-in"), ["opacity", "scale"])).toEqual({
      opacity: "0",
      scale: "0.94",
    });
    expect(await firstFrame(page.getByTestId("blur-in"), ["opacity", "filter"])).toEqual({
      opacity: "0",
      filter: "blur(8px)",
    });
  });

  test("pop springs on --spring-bouncy, overshooting a little before it settles", async ({
    page,
  }) => {
    await page.goto("/?scene=pop");
    const scales = await page.getByTestId("pop").evaluate(async (element) => {
      const seen: number[] = [];
      const start = performance.now();
      while (performance.now() - start < 1200) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        seen.push(new DOMMatrix(getComputedStyle(element).transform).a);
      }
      return seen;
    });
    const peak = Math.max(...scales);
    expect(peak).toBeGreaterThan(1.01);
    expect(peak).toBeLessThan(1.2);
    expect(scales.at(-1)).toBeCloseTo(1, 2);
  });

  test("pop waits for its delay before it springs", async ({ page }) => {
    await page.goto("/?scene=pop-delayed");
    const seen = await page.getByTestId("pop").evaluate(async (element) => {
      const samples: { at: number; opacity: number }[] = [];
      const start = performance.now();
      while (performance.now() - start < 1600) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        samples.push({
          at: performance.now() - start,
          opacity: Number(getComputedStyle(element).opacity),
        });
      }
      return samples;
    });
    // Hidden for the first 300 ms, then shown in full.
    expect(seen.filter((sample) => sample.at < 300).every((sample) => sample.opacity === 0)).toBe(
      true,
    );
    expect(seen.at(-1)?.opacity).toBe(1);
  });

  test("stagger-list offsets its children by 40 ms", async ({ page }) => {
    await page.goto("/?scene=layout");
    const list = page.getByTestId("stagger-list");
    expect((await timing(list)).name).toBe("none");
    const rows = await list.locator(":scope > li").all();
    const delays = [];
    for (const row of rows) {
      expect(await timing(row)).toEqual({ name: "k-fade-up", duration: "0.2s", ease: enter });
      delays.push(await row.evaluate((el) => getComputedStyle(el).animationDelay));
    }
    expect(delays).toEqual(["0s", "0.04s", "0.08s", "0.12s", "0.16s"]);
  });

  test("collapse grows its height from nothing over 200 ms with ease-standard", async ({
    page,
  }) => {
    await page.goto("/?scene=layout");
    const collapse = page.getByTestId("collapse");
    expect(await timing(collapse)).toEqual({
      name: "k-collapse",
      duration: "0.2s",
      ease: standard,
    });
    const heights = await collapse.evaluate((element) => {
      const animation = window.runningAnimation(element);
      animation?.pause();
      if (animation) animation.currentTime = 0;
      const start = element.getBoundingClientRect().height;
      if (animation) animation.currentTime = 100;
      const middle = element.getBoundingClientRect().height;
      animation?.finish();
      return { start, middle, end: element.getBoundingClientRect().height };
    });
    expect(heights.start).toBe(0);
    expect(heights.middle).toBeGreaterThan(0);
    expect(heights.middle).toBeLessThan(heights.end);
    expect(heights.end).toBe(96);
  });

  test("flip turns the card to its back face over 480 ms, in depth, never showing text mirrored", async ({
    page,
  }) => {
    await page.goto("/?scene=layout");
    const flip = page.getByTestId("flip");
    for (const face of ["front", "back"]) {
      expect(
        await page.getByTestId(face).evaluate((el) => getComputedStyle(el).backfaceVisibility),
      ).toBe("hidden");
    }
    await expect
      .poll(() => flip.evaluate((el) => el.getAnimations().length), { timeout: 5000 })
      .toBeGreaterThan(0);
    const animation = await flip.evaluate((element) => {
      const [running] = element.getAnimations();
      const timing = running?.effect?.getComputedTiming();
      return { duration: timing?.duration, easing: running?.effect?.getTiming().easing };
    });
    expect(animation).toEqual({ duration: 480, easing: standard });
    // Ends turned half a turn about the vertical axis, seen from --perspective-near (600 px).
    await expect
      .poll(() => flip.evaluate((el) => el.getAnimations().length), { timeout: 2000 })
      .toBe(0);
    const matrix = await flip.evaluate((element) => {
      const m = new DOMMatrix(getComputedStyle(element).transform);
      return { m11: m.m11, m34: m.m34 };
    });
    expect(matrix.m11).toBeCloseTo(-1, 5);
    // The perspective term, whose sign the half turn flips.
    expect(Math.abs(matrix.m34)).toBeCloseTo(1 / 600, 6);
  });

  test("shake moves side to side for 320 ms", async ({ page }) => {
    await page.goto("/?scene=css-presets");
    const shake = page.getByTestId("shake");
    expect(await timing(shake)).toEqual({ name: "k-shake", duration: "0.32s", ease: standard });
    const positions = await shake.evaluate((element) => {
      const animation = window.runningAnimation(element);
      animation?.pause();
      return [64, 128, 192, 256].map((time) => {
        if (animation) animation.currentTime = time;
        return getComputedStyle(element).translate;
      });
    });
    expect(positions).toEqual(["-4px", "4px", "-4px", "4px"]);
  });

  test("pulse-ring and shimmer loop every 1.6 s; shimmer is linear", async ({ page }) => {
    await page.goto("/?scene=css-presets");
    for (const [preset, ease] of [
      ["pulse-ring", standard],
      ["shimmer", "linear"],
    ] as const) {
      const layer = await page.getByTestId(preset).evaluate((element) => {
        const style = getComputedStyle(element, "::after");
        return {
          duration: style.animationDuration,
          count: style.animationIterationCount,
          ease: style.animationTimingFunction,
        };
      });
      expect(layer, preset).toEqual({ duration: "1.6s", count: "infinite", ease });
    }
  });

  test("trace draws a path as one line over 480 ms to 1.2 s by its length, with ease-in-out", async ({
    page,
  }) => {
    await page.goto("/?scene=trace");
    const drawing = (id: string) =>
      page
        .getByTestId(id)
        .locator("path")
        .evaluateAll((paths) =>
          paths.map((path) => {
            const style = getComputedStyle(path);
            return {
              name: style.animationName,
              duration: style.animationDuration,
              delay: style.animationDelay,
              ease: style.animationTimingFunction,
              dash: style.strokeDasharray,
            };
          }),
        );
    expect(await drawing("trace-100")).toEqual([
      { name: "k-trace", duration: "0.48s", delay: "0s", ease: inOut, dash: "100px" },
    ]);
    expect((await drawing("trace-800"))[0]?.duration).toBe("0.8s");
    expect((await drawing("trace-2000"))[0]?.duration).toBe("1.2s");
    // Two lines draw one after the other, as one line 600 px long.
    expect((await drawing("trace-two")).map((d) => [d.delay, d.duration])).toEqual([
      ["0s", "0.2s"],
      ["0.2s", "0.4s"],
    ]);
    expect((await drawing("trace-own"))[0]?.duration).toBe("0.7s");
    // It starts undrawn and ends fully drawn.
    const offsets = await page
      .getByTestId("trace-100")
      .locator("path")
      .evaluate((path) => {
        const [animation] = path.getAnimations();
        animation?.pause();
        if (animation) animation.currentTime = 0;
        const start = getComputedStyle(path).strokeDashoffset;
        animation?.finish();
        return [start, getComputedStyle(path).strokeDashoffset];
      });
    expect(offsets).toEqual(["100px", "0px"]);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("each preset plays its reduced form", async ({ page }) => {
      await page.goto("/?scene=layout");
      const fade = { name: "k-fade", duration: "0.12s", ease: enter };
      // stagger-list fades its children in; the list itself stays still.
      expect((await timing(page.getByTestId("stagger-list"))).name).toBe("none");
      for (const row of await page.getByTestId("stagger-list").locator(":scope > li").all()) {
        expect(await timing(row)).toEqual(fade);
      }
      expect(await timing(page.getByTestId("collapse"))).toEqual(fade);
      // flip fades in on its back face, lying flat.
      expect(await timing(page.getByTestId("flip"))).toEqual(fade);
      await page.waitForTimeout(600);
      const faces = await page.getByTestId("flip").evaluate((element) => ({
        transform: getComputedStyle(element).transform,
        front: getComputedStyle(element.children[0] as Element).visibility,
        back: getComputedStyle(element.children[1] as Element).rotate,
      }));
      expect(faces).toEqual({ transform: "none", front: "hidden", back: "none" });

      await page.goto("/?scene=trace");
      expect(await timing(page.getByTestId("trace-800"))).toEqual(fade);
      const line = await page
        .getByTestId("trace-800")
        .locator("path")
        .evaluate((path) => [
          getComputedStyle(path).animationName,
          getComputedStyle(path).strokeDasharray,
        ]);
      expect(line).toEqual(["none", "none"]);

      // shake and wiggle only move an element already on screen, so they play nothing.
      await page.goto("/?scene=css-presets");
      for (const id of ["shake", "wiggle"]) {
        const still = await page.getByTestId(id).evaluate((element) => ({
          name: getComputedStyle(element).animationName,
          running: element.getAnimations().length,
          translate: getComputedStyle(element).translate,
        }));
        expect(still, id).toEqual({ name: "none", running: 0, translate: "none" });
      }
      // The other CSS presets fade in.
      for (const id of ["fade-up", "slide-in-right", "scale-in", "blur-in"]) {
        expect(await timing(page.getByTestId(id)), id).toEqual(fade);
      }
    });
  });
});
