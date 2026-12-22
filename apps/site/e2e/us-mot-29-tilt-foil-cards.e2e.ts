import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Tilt card and foil card on their pages: the tilt, the layout box, focus, touch and still foil. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const card = (page: Page, name: string) => stage(page).locator(`[data-slot=${name}]`).first();
/** The part of the card that leans. */
const plane = (page: Page, name: string) => card(page, name).locator(":scope > div").first();

/** How far an element is turned out of the page, in degrees. */
const leanOf = (element: Locator) =>
  element.evaluate((node) => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    const size = Math.hypot(matrix.m11, matrix.m12, matrix.m13) || 1;
    const other = Math.hypot(matrix.m21, matrix.m22, matrix.m23) || 1;
    // The way the card faces: the sides' cross product, against straight out of the page.
    const out = (matrix.m11 * matrix.m22 - matrix.m12 * matrix.m21) / (size * other);
    return (Math.acos(Math.min(1, out)) * 180) / Math.PI;
  });

async function pointAt(page: Page, element: Locator, x: number, y: number) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The card isn't on the page.");
  await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
}

test.describe("US-MOT-29 Tilt and foil cards", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const [name, most] of [
    ["tilt-card", 8],
    ["foil-card", 12],
  ] as const) {
    test(`${name} turns up to ${most}° toward the pointer, keeps its place on the page and eases back`, async ({
      page,
    }) => {
      await openAnimation(page, `/effects/${name}`);
      const before = await card(page, name).boundingBox();
      await pointAt(page, card(page, name), 0.97, 0.5);
      await expect.poll(() => leanOf(plane(page, name))).toBeGreaterThan(most * 0.85);
      expect(await leanOf(plane(page, name))).toBeLessThanOrEqual(most + 0.1);
      expect(await card(page, name).boundingBox()).toEqual(before);
      await page.mouse.move(2, 2);
      // The foil card's light goes on drifting, which leans it a little.
      await expect.poll(() => leanOf(plane(page, name))).toBeLessThan(most / 2);
    });

    test(`${name} settles at 4° with keyboard focus, and its button can still be pressed`, async ({
      page,
    }) => {
      await openAnimation(page, `/effects/${name}`);
      const target = card(page, name).locator("[tabindex='0']").first();
      // Keyboard focus, as Tab gives it.
      await page.keyboard.press("Tab");
      await target.focus();
      await expect
        .poll(async () => Math.abs((await leanOf(plane(page, name))) - 4))
        .toBeLessThan(0.2);
      const button = card(page, name).getByRole("button").first();
      await button.focus();
      await expect(button).toBeFocused();
      await expect
        .poll(async () => Math.abs((await leanOf(plane(page, name))) - 4))
        .toBeLessThan(0.2);
    });

    test(`${name} doesn't move under reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openAnimation(page, `/effects/${name}`);
      await pointAt(page, card(page, name), 0.97, 0.2);
      await expect(card(page, name)).toHaveAttribute("data-still", "");
      expect(await leanOf(plane(page, name))).toBeLessThan(0.01);
    });
  }

  test("a layer of the tilt card shifts further than what lies under it", async ({ page }) => {
    await openAnimation(page, "/effects/tilt-card");
    const layer = card(page, "tilt-card").locator("[data-slot=tilt-layer]").first();
    const shift = () =>
      layer.evaluate((node) => Math.abs(new DOMMatrix(getComputedStyle(node).transform).m41));
    expect(await shift()).toBeLessThan(0.01);
    await pointAt(page, card(page, "tilt-card"), 0.97, 0.5);
    await expect.poll(shift).toBeGreaterThan(4);
  });

  test("high contrast takes the glare and the foil off", async ({ page }) => {
    await openAnimation(page, "/effects/tilt-card?stage-mode=high-contrast");
    await expect(card(page, "tilt-card").locator("[data-glare]").first()).toBeHidden();
    await openAnimation(page, "/effects/foil-card?stage-mode=high-contrast");
    const lit = card(page, "foil-card").locator("[data-face=front] [style*='--foil-grad']");
    for (const layer of await lit.all()) await expect(layer).toBeHidden();
  });

  test("the foil card's light keeps 50 fps with glitter, with no long task @perf", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/foil-card?preset=pulli-glitter");
    await expect(card(page, "foil-card").locator("canvas").first()).toBeVisible();
    // Its light drifts by itself for as long as it is on screen.
    const speed = await speedWhilePlaying(card(page, "foil-card"), {
      while: "[data-finish=glitter]",
    });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-29 on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const name of ["tilt-card", "foil-card"]) {
    test(`${name} lies flat when it is touched`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      await card(page, name).tap({ position: { x: 20, y: 200 } });
      await expect(card(page, name)).toBeVisible();
      expect(await leanOf(plane(page, name))).toBeLessThan(0.01);
    });
  }
});
