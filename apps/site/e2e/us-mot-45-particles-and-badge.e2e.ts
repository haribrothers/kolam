import { expect, type Locator, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { expectChanged, expectDrawn, pictureOf, stillPicture } from "./support/drawn-stage";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, dragBy, expectFingerScrollsPage, inStage } from "./support/stage-scroll";

/** The particle morph and the badge swing: pointers, keys, scrolling and their still forms. */

const badgeOf = (item: Locator) => item.getByRole("group", { name: "Event badge" });

/** Waits until the badge hangs in one place, and gives that place. */
async function settled(badge: Locator) {
  let last = await boxOf(badge);
  // Two looks between the same two frames, or one at the top of a swing, prove nothing.
  let rests = 0;
  await expect
    .poll(
      async () => {
        const now = await boxOf(badge);
        rests = Math.hypot(now.x - last.x, now.y - last.y) < 0.05 ? rests + 1 : 0;
        last = now;
        return rests;
      },
      { timeout: 30_000, intervals: [120] },
    )
    .toBeGreaterThanOrEqual(3);
  return last;
}

test.describe("US-MOT-45 Particle morph", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("Next shape streams the particles into the other shape, which then rests", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/particle-morph?drift=0");
    const item = inStage(page, "particle-morph");
    await expectDrawn(item);
    const stage = item.getByRole("img", { name: "A lotus, then an oil lamp" });
    const lotus = await stillPicture(stage);
    await expect(item).toHaveAttribute("data-active", "0");
    await item.getByRole("button", { name: "Next shape" }).click();
    await expect(item).toHaveAttribute("data-active", "1");
    await expectChanged(stage, lotus);
    expect((await stillPicture(stage)).equals(lotus)).toBe(false);
  });

  test("they part around the pointer and spring back, and a click bursts them", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/particle-morph?drift=0");
    const item = inStage(page, "particle-morph");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    const rest = await stillPicture(stage);
    await stage.hover();
    await expectChanged(stage, rest);
    const parted = await stillPicture(stage);
    const { x, y, width, height } = await boxOf(stage);
    await page.mouse.click(x + width / 2, y + height / 2);
    await expectChanged(stage, parted);
    await page.mouse.move(2, 2);
    await stillPicture(stage);
  });

  test("Enter bursts them, and Play again repeats the entrance", async ({ page }) => {
    await openAnimation(page, "/effects/particle-morph?drift=0");
    const item = inStage(page, "particle-morph");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    await stage.focus();
    const rest = await stillPicture(stage);
    await page.keyboard.press("Enter");
    await expectChanged(stage, rest);
    const again = await stillPicture(stage);
    await item.getByRole("button", { name: "Play again" }).click();
    await expectChanged(stage, again);
  });

  test("source text spells the word, which names it", async ({ page }) => {
    await openAnimation(page, "/effects/particle-morph?source=text&text=Lotus&drift=0");
    const item = inStage(page, "particle-morph");
    await expectDrawn(item);
    await expect(item.getByRole("img", { name: "Lotus", exact: true })).toBeVisible();
    await stillPicture(item);
  });
});

test.describe("US-MOT-45 Badge swing", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("dragged and let go, the badge follows the hand and swings back to where it hung", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0&damping=1");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const badge = badgeOf(item);
    const home = await settled(badge);
    const [x, y] = [home.x + home.width / 2, home.y + home.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y + 10, { steps: 10 });
    await expect.poll(async () => (await boxOf(badge)).x - home.x).toBeGreaterThan(30);
    await page.mouse.up();
    const after = await settled(badge);
    expect(Math.abs(after.x - home.x)).toBeLessThan(2);
    expect(Math.abs(after.y - home.y)).toBeLessThan(2);
    // A drag is no click, so it still shows its front.
    await expect(item).not.toHaveAttribute("data-turned");
  });

  test("with focus, the arrow keys nudge it and Enter gives it a swing", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0&damping=1");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const badge = badgeOf(item);
    for (const key of ["ArrowLeft", "Enter"]) {
      const home = await settled(badge);
      await badge.focus();
      await page.keyboard.press(key);
      await expect
        .poll(async () => {
          const now = await boxOf(badge);
          return Math.hypot(now.x - home.x, now.y - home.y);
        })
        .toBeGreaterThan(3);
    }
  });

  test("a click and the Turn over button each show its other side", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const badge = badgeOf(item);
    await expect(badge.getByText("Anjali Rao")).toBeVisible();
    await settled(badge);
    await badge.click();
    await expect(item).toHaveAttribute("data-turned", "");
    // The side that faces away is out of the accessibility tree, so its words are read once.
    await expect(badge).toMatchAriaSnapshot(
      `- group "Event badge":\n  - paragraph: Pulli Conf 2027`,
    );
    await item.getByRole("button", { name: "Turn over" }).click();
    await expect(item).not.toHaveAttribute("data-turned");
  });

  test("Pause stops the breeze", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?damping=1");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    await item.getByRole("button", { name: "Pause" }).click();
    await settled(badgeOf(item));
  });

  test("the badge shows a focus ring", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const badge = badgeOf(item);
    await badge.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(badge).toBeFocused();
    await expect
      .poll(() => badge.evaluate((node) => getComputedStyle(node).boxShadow))
      .not.toBe("none");
  });

  test("in right-to-left text it hangs at the other side", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0&damping=1&anchor=start&size=0.4");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const middle = async () => {
      const badge = await settled(badgeOf(item));
      const box = await boxOf(item);
      return badge.x + badge.width / 2 - (box.x + box.width / 2);
    };
    expect(await middle()).toBeLessThan(-10);
    const rail = page.getByTestId("customise-panel");
    await rail.getByRole("tab", { name: "Style", exact: true }).click();
    await rail.getByRole("radio", { name: "RTL", exact: true }).click();
    await expect.poll(middle, { timeout: 40_000 }).toBeGreaterThan(10);
  });
});

test.describe("US-MOT-45 Badge swing on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger that moves up over the badge scrolls the page", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    await settled(badgeOf(item));
    await expectFingerScrollsPage(page, badgeOf(item));
  });

  test("the whole badge shows on a narrow screen", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=0&orientation=landscape&size=0.9");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    const badge = await settled(badgeOf(item));
    const box = await boxOf(item);
    expect(badge.x).toBeGreaterThanOrEqual(box.x);
    expect(badge.x + badge.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  });
});

test.describe("US-MOT-45 Without movement", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("with reduced motion the badge hangs still and still turns over", async ({ page }) => {
    await openAnimation(page, "/effects/badge-swing");
    const item = inStage(page, "badge-swing");
    await expect(item).toHaveAttribute("data-still", "");
    const front = await stillPicture(item);
    await item.getByRole("button", { name: "Turn over" }).click();
    await expect(item).toHaveAttribute("data-turned", "");
    await expectChanged(item, front);
  });

  test("with reduced motion the particles are the finished shape in still dots", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/particle-morph");
    const item = inStage(page, "particle-morph");
    await expect(item).toHaveAttribute("data-still", "");
    const stage = item.getByRole("img");
    await expect(stage.locator("canvas")).toBeVisible();
    await stage.hover();
    const lotus = await stillPicture(stage);
    await item.getByRole("button", { name: "Next shape" }).click();
    await expectChanged(stage, lotus);
  });
});

test.describe("US-MOT-45 Without WebGL2", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("each item shows its still form", async ({ page }) => {
    await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        kind: string,
        ...rest: unknown[]
      ) {
        return kind === "webgl2" ? null : Reflect.apply(context, this, [kind, ...rest]);
      } as typeof context;
    });
    const stands = {
      "model-stage": "img",
      "particle-morph": "canvas",
      "kolam-3d": "[role=img] svg",
      "badge-swing": "[data-part=badge]",
    };
    for (const [name, picture] of Object.entries(stands)) {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expect(item.locator('[data-part="canvas"]')).toHaveAttribute("data-state", "failed");
      await expect(item.locator(picture).first(), name).toBeVisible();
      await stillPicture(item);
    }
  });
});

test.describe("US-MOT-45 Speed of the particles and the badge", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("four thousand particles morph at 50 frames a second or more on a slow machine @perf", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/particle-morph?autoplay=1.5");
    const item = inStage(page, "particle-morph");
    await expectDrawn(item);
    const first = await pictureOf(item);
    await expectChanged(item, first);
    const { fps, longest } = await speedWhilePlaying(item, { while: '[data-state="ready"]' });
    expect(fps).toBeGreaterThanOrEqual(50);
    expect(longest).toBeLessThanOrEqual(50);
  });

  test("the badge swings at 50 frames a second or more on a slow machine @perf", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/badge-swing?breeze=1&damping=0");
    const item = inStage(page, "badge-swing");
    await expectDrawn(item);
    await dragBy(page, badgeOf(item), 120, false);
    const { fps, longest } = await speedWhilePlaying(item, { while: '[data-state="ready"]' });
    expect(fps).toBeGreaterThanOrEqual(50);
    expect(longest).toBeLessThanOrEqual(50);
  });
});
