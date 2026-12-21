import { expect, type Page, test } from "@playwright/test";
import { openAnimation, toggleReducedMotion } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Rangoli bloom on its page: rings of petals that open round a point once, then hold. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const bloom = (page: Page) => stage(page).locator("[data-slot=rangoli-bloom]");
const publish = (page: Page) => stage(page).getByRole("button", { name: "Publish theme" });

/** Each petal's ring, its opacity and the running animations on it. */
const petals = (page: Page) =>
  bloom(page).evaluate((root) =>
    [...root.querySelectorAll<SVGElement>("[data-petal]")].map((petal) => ({
      ring: Number(petal.dataset.ring),
      opacity: Number(getComputedStyle(petal).opacity),
      animations: petal.getAnimations().map((animation) => ({
        delay: animation.effect?.getTiming().delay ?? 0,
        end: Number(animation.effect?.getComputedTiming().endTime ?? 0),
        state: animation.playState,
      })),
    })),
  );

/** The centre of the bloom's drawing and of the button, in px from the page's corner. */
const centres = (page: Page) =>
  bloom(page).evaluate((root) => {
    const centre = (box: DOMRect) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
    const middle = root.querySelector("[data-centre]") as SVGGraphicsElement;
    return {
      bloom: centre(middle.getBoundingClientRect()),
      button: centre((root.querySelector("button") as HTMLElement).getBoundingClientRect()),
    };
  });

test.describe("US-MOT-10 Rangoli bloom", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("three rings of eight petals open from the inside out, a stagger apart, once within the trace time, then hold", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/rangoli-bloom");
    await expect(bloom(page).locator("[data-petal]")).toHaveCount(24);
    await publish(page).click();
    const playing = await petals(page);
    const rings = [0, 1, 2].map((ring) => playing.filter((petal) => petal.ring === ring));
    expect(rings.map((ring) => ring.length)).toEqual([8, 8, 8]);
    // A token in ms, written in ms or s.
    const token = (name: string) =>
      page.evaluate((property) => {
        const value = getComputedStyle(document.documentElement).getPropertyValue(property).trim();
        return Number.parseFloat(value) * (/\ds$/.test(value) && !value.endsWith("ms") ? 1000 : 1);
      }, name);
    const stagger = await token("--stagger");
    const trace = await token("--duration-trace");
    // Each ring starts one stagger after the one inside it.
    const starts = rings.map((ring) =>
      Math.min(...ring.flatMap((p) => p.animations.map((a) => a.delay))),
    );
    const [first = 0, second = 0, third = 0] = starts;
    expect(second - first).toBeCloseTo(stagger, 0);
    expect(third - second).toBeCloseTo(stagger, 0);
    // The whole bloom ends within the trace time.
    const ends = playing.flatMap((petal) => petal.animations.map((animation) => animation.end));
    expect(Math.max(...ends)).toBeLessThanOrEqual(trace + 1);
    // Then it holds its final frame, every petal shown and nothing running.
    await expect
      .poll(async () => (await petals(page)).every((petal) => petal.opacity > 0.99))
      .toBe(true);
    await expect
      .poll(async () =>
        (await petals(page)).flatMap((p) => p.animations).filter((a) => a.state === "running"),
      )
      .toEqual([]);
  });

  test("it blooms round the button's centre when the button is pressed with Enter or Space, as for a click", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/rangoli-bloom");
    await publish(page).focus();
    await page.keyboard.press("Enter");
    let at = await centres(page);
    expect(Math.abs(at.bloom.x - at.button.x)).toBeLessThan(2);
    expect(Math.abs(at.bloom.y - at.button.y)).toBeLessThan(2);
    await page.keyboard.press(" ");
    at = await centres(page);
    expect(Math.abs(at.bloom.x - at.button.x)).toBeLessThan(2);
    expect(Math.abs(at.bloom.y - at.button.y)).toBeLessThan(2);
  });

  test("nothing is announced: the drawing is hidden from assistive tech and the page says what happened", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/rangoli-bloom");
    await publish(page).click();
    await expect(bloom(page).locator("svg").locator("xpath=..")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("Theme published");
  });

  test("with reduced motion the finished rangoli shows at once, with no movement", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/rangoli-bloom");
    await toggleReducedMotion(page);
    await publish(page).click();
    const shown = await petals(page);
    expect(shown.flatMap((petal) => petal.animations)).toEqual([]);
    expect(shown.every((petal) => petal.opacity > 0.99)).toBe(true);
  });
});

test.describe("US-MOT-10 Rangoli bloom speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  // Pressed again each time a bloom has opened and holds, so it blooms for the whole window.
  test("blooming, it keeps 50 fps for 5 s with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/interactions/rangoli-bloom");
    await expect(bloom(page).locator("[data-petal]")).toHaveCount(24);
    const speed = await speedWhilePlaying(bloom(page), { while: "animations", again: "button" });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});
