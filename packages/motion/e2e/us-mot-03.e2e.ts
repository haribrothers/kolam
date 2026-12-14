import { expect, type Locator, test } from "@playwright/test";
import { motionPresets } from "../src/presets";

const presets = Object.entries(motionPresets);
// stagger-list moves its children and trace its lines; US-MOT-05 checks those.
const fading = presets
  .filter(([, info]) => info.engine === "css" && info.reduced === "fade")
  .map(([name]) => name)
  .filter((name) => name !== "stagger-list" && name !== "trace");
const loops = presets.filter(([, info]) => info.reduced === "final-frame").map(([name]) => name);

/** The animation an element runs, as its computed name and duration. */
function animation(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { name: style.animationName, duration: style.animationDuration };
  });
}

/** The animation on an element's ::after layer: how it repeats and where it has got to. */
function layer(locator: Locator) {
  return locator.evaluate((element) => {
    const running = document
      .getAnimations()
      .find(
        (a) =>
          a.effect instanceof KeyframeEffect &&
          a.effect.target === element &&
          a.effect.pseudoElement === "::after",
      );
    const timing = running?.effect?.getComputedTiming();
    const style = getComputedStyle(element, "::after");
    return {
      name: style.animationName,
      duration: style.animationDuration,
      iterations: timing?.iterations,
      playState: running?.playState,
      opacity: style.opacity,
    };
  });
}

const reducedFade = { name: "k-fade", duration: "0.12s" };

test.describe("US-MOT-03", () => {
  test.describe("with the system asking for reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("every preset that moves plays a fade at --duration-fast instead", async ({ page }) => {
      await page.goto("/?scene=css-presets");
      expect(fading.length).toBeGreaterThan(0);
      for (const preset of fading) {
        // An exit preset fades out instead.
        const fade = motionPresets[preset as keyof typeof motionPresets].group === "exit";
        expect(await animation(page.getByTestId(preset)), preset).toEqual(
          fade ? { ...reducedFade, name: "k-fade-out" } : reducedFade,
        );
      }
      for (const row of await page.getByTestId("list").locator(":scope > *").all()) {
        expect(await animation(row)).toEqual(reducedFade);
      }
    });

    test("shake and wiggle play nothing, so the element stays where it is", async ({ page }) => {
      await page.goto("/?scene=css-presets");
      const still = presets.filter(([, info]) => info.reduced === "nothing").map(([name]) => name);
      expect(still.sort()).toEqual(["shake", "wiggle"]);
      for (const preset of still) {
        const element = page.getByTestId(preset);
        expect((await animation(element)).name, preset).toBe("none");
        expect(
          await element.evaluate((el) => [
            el.getAnimations().length,
            getComputedStyle(el).opacity,
            getComputedStyle(el).translate,
            getComputedStyle(el).rotate,
          ]),
          preset,
        ).toEqual([0, "1", "none", "none"]);
      }
    });

    test("a loop stops still on its final frame", async ({ page }) => {
      await page.goto("/?scene=css-presets");
      expect(loops).toEqual(expect.arrayContaining(["shimmer", "pulse-ring"]));
      for (const preset of loops) {
        const host = page.getByTestId(preset);
        expect((await animation(host)).name, preset).toBe("none");
        await expect
          .poll(() => layer(host).then((l) => l.playState), { message: preset })
          .toBe("finished");
        expect(await layer(host), preset).toMatchObject({ duration: "0s", iterations: 1 });
      }
      // The ring has faded away; it doesn't sit there half drawn.
      expect((await layer(page.getByTestId("pulse-ring"))).opacity).toBe("0");
    });

    test("a spring jumps to its end state: pop never loads Motion and fades in", async ({
      page,
    }) => {
      const scripts: string[] = [];
      page.on("request", (request) => {
        if (request.resourceType() === "script") scripts.push(request.url());
      });
      await page.goto("/?scene=pop");
      await expect(page.locator("[data-ready]")).toBeAttached();
      const pop = page.getByTestId("pop");
      expect(await animation(pop)).toEqual(reducedFade);
      const state = await pop.evaluate((element) => ({
        scale: getComputedStyle(element).scale,
        transform: element.style.transform,
      }));
      expect(state).toEqual({ scale: "none", transform: "" });
      await page.waitForTimeout(500);
      expect(scripts.filter((url) => url.includes("motion-library"))).toEqual([]);
    });

    test('MotionConfig and the reducedMotion prop set to "never" play presets normally', async ({
      page,
    }) => {
      await page.goto("/?scene=config");
      for (const id of ["never", "own-never"]) {
        expect(await animation(page.getByTestId(id)), id).toEqual({
          name: "k-fade-up",
          duration: "0.2s",
        });
      }
      // "always" inside "never" still reduces.
      expect(await animation(page.getByTestId("always-in-never"))).toEqual(reducedFade);
    });
  });

  test.describe("with no reduced-motion preference", () => {
    test.use({ reducedMotion: "no-preference" });

    test('everything inside MotionConfig reducedMotion="always" follows the reduced rules', async ({
      page,
    }) => {
      const scripts: string[] = [];
      page.on("request", (request) => {
        if (request.resourceType() === "script") scripts.push(request.url());
      });
      await page.goto("/?scene=config");
      await expect(page.locator("[data-ready]")).toBeAttached();
      expect(await animation(page.getByTestId("always"))).toEqual(reducedFade);
      expect(await animation(page.getByTestId("always-in-never"))).toEqual(reducedFade);
      expect(await animation(page.getByTestId("never"))).toEqual({
        name: "k-fade-up",
        duration: "0.2s",
      });
      // The spring never runs.
      expect(await animation(page.getByTestId("pop-always"))).toEqual(reducedFade);
      await page.waitForTimeout(500);
      expect(scripts.filter((url) => url.includes("motion-library"))).toEqual([]);
    });

    test("loops run on --duration-loop, over and over", async ({ page }) => {
      await page.goto("/?scene=css-presets");
      for (const preset of loops) {
        expect(await layer(page.getByTestId(preset)), preset).toMatchObject({
          duration: "1.6s",
          iterations: Number.POSITIVE_INFINITY,
          playState: "running",
        });
      }
    });
  });
});
