import { expect, type Locator, type Page, test } from "@playwright/test";

const enter = "cubic-bezier(0, 0, 0.2, 1)";
const standard = "cubic-bezier(0.2, 0, 0, 1)";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];

async function open(page: Page, scene: string, query = "") {
  await page.goto(`/?scene=${scene}&${query}`);
  await expect(page.locator("[data-ready]")).toBeAttached();
}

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

/** Chosen styles of an element at points of its animation, 0 to 1. */
function frames(locator: Locator, at: number[], properties: string[]) {
  return locator.evaluate(
    (element, { at, properties }) => {
      const animation = window.runningAnimation(element);
      if (!animation) return null;
      animation.pause();
      const duration = Number(animation.effect?.getComputedTiming().duration ?? 0);
      return at.map((point) => {
        animation.currentTime = point * duration;
        const style = getComputedStyle(element);
        return Object.fromEntries(properties.map((p) => [p, style.getPropertyValue(p)]));
      });
    },
    { at, properties },
  );
}

/**
 * How far the element's transform at a point of its animation is from a turn of `x` degrees about
 * the X axis, `y` px down, seen from `perspective` px: the largest difference of any entry.
 */
function turnedFrom(
  locator: Locator,
  at: number,
  expected: { perspective: number; y: number; x: number },
) {
  return locator.evaluate(
    (element, { at, expected }) => {
      const animation = window.runningAnimation(element);
      animation?.pause();
      if (animation) {
        animation.currentTime = at * Number(animation.effect?.getComputedTiming().duration ?? 0);
      }
      const now = new DOMMatrix(getComputedStyle(element).transform).toFloat64Array();
      animation?.play();
      const view = new DOMMatrix();
      view.m34 = -1 / expected.perspective;
      const want = view.translate(0, expected.y).rotate(expected.x, 0, 0).toFloat64Array();
      return Math.max(...now.map((value, index) => Math.abs(value - (want[index] ?? 0))));
    },
    { at, expected },
  );
}

test.describe("US-MOT-20", () => {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`slide-in enters from the side it names over --duration-slow, following the page direction (${dir})`, async ({
      page,
    }) => {
      await open(page, "directional", `dir=${dir}`);
      const flip = (x: string) => (dir === "ltr" ? x : x.startsWith("-") ? x.slice(1) : `-${x}`);
      const start: Record<string, string> = {
        // inline-start is the left edge in left-to-right pages and the right edge in right-to-left.
        "slide-in": `${flip("-100%")} 0%`,
        "from-inline-start": `${flip("-100%")} 0%`,
        "from-inline-end": `${flip("100%")} 0%`,
        "from-top": "0% -100%",
        "from-bottom": "0% 100%",
      };
      for (const [id, translate] of Object.entries(start)) {
        const element = page.getByTestId(id);
        expect(await timing(element), id).toEqual({
          name: "k-slide-in",
          duration: "0.32s",
          ease: enter,
        });
        expect(await frames(element, [0, 1], ["translate"]), id).toEqual([
          { translate },
          { translate: "0% 0%" },
        ]);
      }
      // A list's children take the list's side.
      const child = page.getByTestId("list").locator(":scope > *").first();
      expect(await frames(child, [0], ["translate"])).toEqual([
        { translate: `${flip("100%")} 0%` },
      ]);
    });

    test(`reveal uncovers the element from its start edge over --duration-slow (${dir})`, async ({
      page,
    }) => {
      await open(page, "css-presets", `dir=${dir}`);
      const reveal = page.getByTestId("reveal");
      expect(await timing(reveal)).toEqual({ name: "k-reveal", duration: "0.32s", ease: enter });
      const [start, middle] = (await frames(reveal, [0, 0.5], ["clip-path"])) ?? [];
      expect(start?.["clip-path"]).toBe(
        dir === "ltr" ? "inset(0px 100% 0px 0%)" : "inset(0px 0% 0px 100%)",
      );
      expect(middle?.["clip-path"]).toMatch(
        dir === "ltr" ? /^inset\(0px [1-9][\d.]*% 0px 0%\)$/ : /^inset\(0px 0% 0px [1-9][\d.]*%\)$/,
      );
      // Once it has played nothing is clipped, so its shadow and focus ring show.
      await reveal.evaluate((element) => {
        for (const animation of element.getAnimations()) animation.finish();
      });
      await expect.poll(() => reveal.evaluate((el) => getComputedStyle(el).clipPath)).toBe("none");
    });
  }

  for (const look of looks) {
    test(`highlight flashes accent-subtle and fades back over 480 ms, with no movement (${look.name})`, async ({
      page,
    }) => {
      await open(page, "directional", look.query);
      const row = page.getByTestId("row");
      expect(await timing(row)).toEqual({ name: "k-highlight", duration: "0.48s", ease: standard });
      const accent = await row.evaluate((element) => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = "var(--accent-subtle)";
        element.closest("table")?.after(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return value;
      });
      const seen = await frames(row, [0, 0.5, 1], ["background-color", "translate", "rotate"]);
      expect(seen?.[0]).toEqual({ "background-color": accent, translate: "none", rotate: "none" });
      expect(seen?.[1]?.["background-color"]).not.toBe(accent);
      expect(seen?.[1]).toMatchObject({ translate: "none", rotate: "none" });
      expect(seen?.[2]?.["background-color"]).toBe("rgba(0, 0, 0, 0)");
      const transform = await row.evaluate((el) => getComputedStyle(el).transform);
      expect(transform).toBe("none");
    });
  }

  test("wiggle turns 2° each way twice over --duration-slow, gentler than shake", async ({
    page,
  }) => {
    await open(page, "css-presets");
    const wiggle = page.getByTestId("wiggle");
    expect(await timing(wiggle)).toEqual({ name: "k-wiggle", duration: "0.32s", ease: standard });
    const turns = await frames(wiggle, [0.2, 0.4, 0.6, 0.8], ["rotate", "translate"]);
    expect(turns).toEqual([
      { rotate: "2deg", translate: "none" },
      { rotate: "-2deg", translate: "none" },
      { rotate: "2deg", translate: "none" },
      { rotate: "-2deg", translate: "none" },
    ]);
  });

  test("flip-in turns in from 90° on the X axis, seen from --perspective-near, over --duration-slow", async ({
    page,
  }) => {
    await open(page, "css-presets");
    const flipIn = page.getByTestId("flip-in");
    expect(await timing(flipIn)).toEqual({ name: "k-flip-in", duration: "0.32s", ease: enter });
    expect(await flipIn.evaluate((el) => getComputedStyle(el).backfaceVisibility)).toBe("hidden");
    expect(await turnedFrom(flipIn, 0, { perspective: 600, y: 0, x: 90 })).toBeLessThan(1e-6);
    expect(await turnedFrom(flipIn, 0.5, { perspective: 600, y: 0, x: 90 })).toBeGreaterThan(0.1);
    expect(await turnedFrom(flipIn, 0.9999, { perspective: 600, y: 0, x: 0 })).toBeLessThan(1e-3);
    // Ends flat, where it belongs.
    await flipIn.evaluate((element) => {
      for (const animation of element.getAnimations()) animation.finish();
    });
    expect(await flipIn.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });

  test("tilt-in comes forward from a 12° backward tilt and 24 px lower", async ({ page }) => {
    await open(page, "css-presets");
    const tiltIn = page.getByTestId("tilt-in");
    expect(await timing(tiltIn)).toEqual({ name: "k-tilt-in", duration: "0.32s", ease: enter });
    expect(await tiltIn.evaluate((el) => getComputedStyle(el).backfaceVisibility)).toBe("hidden");
    expect(await turnedFrom(tiltIn, 0, { perspective: 600, y: 24, x: 12 })).toBeLessThan(1e-6);
    expect(await frames(tiltIn, [0], ["opacity"])).toEqual([{ opacity: "0" }]);
    await tiltIn.evaluate((element) => {
      for (const animation of element.getAnimations()) animation.finish();
    });
    // Ends flat, where it belongs.
    await expect.poll(() => tiltIn.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  });

  test("the 3D presets fade in where 3D transforms aren't supported", async ({ page }) => {
    await open(page, "css-presets");
    const fallback = await page.evaluate(() => {
      const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]);
      const supports = rules.find(
        (rule): rule is CSSSupportsRule =>
          rule instanceof CSSSupportsRule && rule.conditionText.includes("preserve-3d"),
      );
      return supports?.cssText ?? "";
    });
    expect(fallback).toMatch(/not \(transform-style: ?preserve-3d\)/);
    expect(fallback).toMatch(/\[data-motion="?flip-in"?\]/);
    expect(fallback).toMatch(/\[data-motion="?tilt-in"?\]/);
    expect(fallback).toMatch(/animation-name: ?k-fade[;\s}]/);
  });

  test("the depth tokens resolve: --perspective 1000px and --perspective-near 600px", async ({
    page,
  }) => {
    await open(page, "css-presets");
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return [
        style.getPropertyValue("--perspective"),
        style.getPropertyValue("--perspective-near"),
      ];
    });
    expect(tokens).toEqual(["1000px", "600px"]);
  });

  /** The reduced forms, whichever way reduced motion is asked for. */
  async function expectReducedForms(page: Page) {
    const fade = { name: "k-fade", duration: "0.12s", ease: enter };
    for (const id of ["reveal", "flip-in", "tilt-in"]) {
      expect(await timing(page.getByTestId(id)), id).toEqual(fade);
    }
    // 3D presets lie flat.
    expect(await page.getByTestId("flip-in").evaluate((el) => getComputedStyle(el).transform)).toBe(
      "none",
    );
    // wiggle and shake play nothing: they stay where they are.
    for (const id of ["wiggle", "shake"]) {
      const still = await page.getByTestId(id).evaluate((element) => ({
        name: getComputedStyle(element).animationName,
        running: element.getAnimations().length,
        opacity: getComputedStyle(element).opacity,
      }));
      expect(still, id).toEqual({ name: "none", running: 0, opacity: "1" });
    }
    // highlight keeps its colour flash, which doesn't move.
    expect(await timing(page.getByTestId("highlight"))).toEqual({
      name: "k-highlight",
      duration: "0.48s",
      ease: standard,
    });
  }

  test.describe("with the system asking for reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("highlight keeps its flash, wiggle plays nothing and the others fade at --duration-fast", async ({
      page,
    }) => {
      await open(page, "css-presets");
      await expectReducedForms(page);
      await open(page, "directional", "dir=rtl");
      expect(await timing(page.getByTestId("from-inline-start"))).toEqual({
        name: "k-fade",
        duration: "0.12s",
        ease: enter,
      });
    });
  });

  test('MotionConfig reducedMotion="always" plays the same reduced forms', async ({ page }) => {
    await open(page, "css-presets-always");
    await expectReducedForms(page);
  });
});
