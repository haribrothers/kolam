import { expect, type Locator, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];

/** The animation an element runs, as its computed timing. */
function timing(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      delay: style.animationDelay,
      ease: style.animationTimingFunction,
    };
  });
}

/** Where an element is and how visible it is at a point in its animation. */
function frameAt(locator: Locator, at: "start" | "end") {
  return locator.evaluate((element, at) => {
    const animation = window.runningAnimation(element);
    if (!animation) return null;
    animation.pause();
    const { delay = 0, duration = 0 } = animation.effect?.getComputedTiming() ?? {};
    animation.currentTime = at === "start" ? Number(delay) : Number(delay) + Number(duration);
    const style = getComputedStyle(element);
    return { opacity: style.opacity, translate: style.translate };
  }, at);
}

/** The delays of a list's children, in milliseconds. */
function childDelays(list: Locator) {
  return list.evaluate((element) =>
    [...element.children].map(
      (child) => Number.parseFloat(getComputedStyle(child).animationDelay) * 1000,
    ),
  );
}

test.describe("US-MOT-02", () => {
  for (const look of looks) {
    test(`fade-up raises the card 12 px while it fades in over 200 ms (${look.name})`, async ({
      page,
    }) => {
      await page.goto(`/?scene=fade-up&${look.query}`);
      const card = page.getByTestId("card");
      expect(await timing(card)).toEqual({
        name: "k-fade-up",
        duration: "0.2s",
        delay: "0s",
        ease: "cubic-bezier(0, 0, 0.2, 1)",
      });
      expect(await frameAt(card, "start")).toEqual({ opacity: "0", translate: "0px 12px" });
      expect(await frameAt(card, "end")).toEqual({ opacity: "1", translate: "0px" });
    });
  }

  test('a list with stagger="fast" starts each row 40 ms after the one before', async ({
    page,
  }) => {
    await page.goto("/?scene=lists");
    const list = page.getByTestId("five");
    expect(await childDelays(list)).toEqual([0, 40, 80, 120, 160]);
    for (const row of await list.locator("li").all()) {
      expect((await timing(row)).name).toBe("k-fade-up");
    }
  });

  test("in a list of 20 rows only the first 8 stagger; the rest start with the 8th", async ({
    page,
  }) => {
    await page.goto("/?scene=lists");
    const delays = await childDelays(page.getByTestId("twenty"));
    expect(delays).toHaveLength(20);
    expect(delays.slice(0, 8)).toEqual([0, 40, 80, 120, 160, 200, 240, 280]);
    expect(new Set(delays.slice(8))).toEqual(new Set([280]));
  });

  test("a stagger in milliseconds spaces the rows that far apart", async ({ page }) => {
    await page.goto("/?scene=lists");
    expect(await childDelays(page.getByTestId("custom"))).toEqual([0, 60, 120]);
  });

  test("duration, ease and delay replace the preset's timing", async ({ page }) => {
    await page.goto("/?scene=overrides");
    expect(await timing(page.getByTestId("enter"))).toEqual({
      name: "k-fade-up",
      duration: "0.32s",
      delay: "0s",
      ease: "cubic-bezier(0, 0, 0.2, 1)",
    });
    expect(await timing(page.getByTestId("standard"))).toEqual({
      name: "k-fade-up",
      duration: "0.2s",
      delay: "0.04s",
      ease: "cubic-bezier(0.2, 0, 0, 1)",
    });
  });

  test("duration and ease replace the timing of a JavaScript preset too", async ({ page }) => {
    await page.goto("/?scene=overrides");
    const turn = (id: string) =>
      page.getByTestId(id).evaluate((element) => {
        const [running] = element.getAnimations();
        const effect = running?.effect;
        return effect
          ? { duration: effect.getComputedTiming().duration, easing: effect.getTiming().easing }
          : null;
      });
    await expect.poll(() => turn("flip"), { timeout: 5000 }).not.toBeNull();
    expect(await turn("flip")).toEqual({ duration: 320, easing: "cubic-bezier(0, 0, 0.2, 1)" });
    await expect.poll(() => turn("flip-linear"), { timeout: 5000 }).not.toBeNull();
    expect(await turn("flip-linear")).toEqual({ duration: 480, easing: "linear" });
  });

  test("clicks and typing reach content while it is still animating in", async ({ page }) => {
    await page.goto("/?scene=input");
    const form = page.getByTestId("form");
    const input = page.getByRole("textbox", { name: "Name" });
    // Real pointer and key presses at the controls' current place, without waiting for them to
    // stop moving, as a person would.
    const centre = async (locator: Locator) => {
      const box = await locator.boundingBox();
      if (!box) throw new Error("The control isn't on screen.");
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    await page.mouse.click(...(await centre(input)));
    await page.keyboard.type("Asha");
    await page.mouse.click(...(await centre(page.getByRole("button", { name: "Clicked 0" }))));
    // The 4 s entrance is still running when the input is handled.
    const state = await form.evaluate((element) => {
      const [animation] = element.getAnimations();
      return { playState: animation?.playState, time: Number(animation?.currentTime ?? 0) };
    });
    expect(state.playState).toBe("running");
    expect(state.time).toBeLessThan(4000);
    await expect(input).toHaveValue("Asha");
    await expect(page.getByRole("button", { name: "Clicked 1" })).toBeVisible();
  });
});
