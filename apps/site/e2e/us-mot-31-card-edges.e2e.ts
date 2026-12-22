import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Edge trace, edge glow, focus grid and side hover on their pages. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const cards = (page: Page, name: string) => stage(page).locator(`[data-card=${name}]`);
const grid = (page: Page) => stage(page).locator("[data-slot=focus-grid]");

/** The drawn edge as it is now, for telling whether it has changed. */
const picture = (canvas: Locator) =>
  canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());
const inkOf = (canvas: Locator) =>
  canvas.evaluate((element) => {
    const { width, height } = element as HTMLCanvasElement;
    const pixels = (element as HTMLCanvasElement)
      .getContext("2d")
      ?.getImageData(0, 0, width, height).data;
    let lit = 0;
    for (let at = 3; pixels && at < pixels.length; at += 4) if ((pixels[at] ?? 0) > 0) lit++;
    return lit;
  });

test.describe("US-MOT-31 Card edges and grids", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const style of ["beam", "electric", "star"])
    test(`the ${style} travels round the edge and never shifts the card`, async ({ page }) => {
      await openAnimation(page, `/effects/edge-trace?style=${style}`);
      const card = cards(page, "edge-trace");
      const canvas = card.locator("canvas");
      await expect.poll(() => inkOf(canvas)).toBeGreaterThan(50);
      const box = await card.boundingBox();
      const before = await picture(canvas);
      await expect.poll(() => picture(canvas)).not.toBe(before);
      expect(await card.boundingBox()).toEqual(box);
    });

  test("the trace stands still under reduced motion and is off in high contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/edge-trace");
    const canvas = cards(page, "edge-trace").locator("canvas");
    await expect.poll(() => inkOf(canvas)).toBeGreaterThan(50);
    const before = await picture(canvas);
    // Two frames later it is the same picture.
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    expect(await picture(canvas)).toBe(before);
    await openAnimation(page, "/effects/edge-trace?stage-mode=high-contrast");
    await expect(cards(page, "edge-trace").locator("canvas")).toBeHidden();
  });

  test("one light crosses the borders of the group as the pointer moves", async ({ page }) => {
    await openAnimation(page, "/effects/edge-glow?group=true");
    const [first, second] = [cards(page, "edge-glow").nth(0), cards(page, "edge-glow").nth(1)];
    const box = await first.boundingBox();
    if (!box) throw new Error("The card isn't on the page.");
    // At the end edge of the first card the light reaches the second one's border too.
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
    const on = (card: Locator) =>
      card.evaluate((element) => (element as HTMLElement).style.getPropertyValue("--k-on"));
    await expect.poll(() => on(first)).toBe("1");
    await expect.poll(() => on(second)).toBe("1");
  });

  test("a card's artwork plays while it is hovered and rests when the pointer leaves", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/edge-glow");
    expect(
      await cards(page, "edge-glow").locator("[data-slot=edge-glow-art]").count(),
    ).toBeGreaterThanOrEqual(3);
    const first = cards(page, "edge-glow").first();
    await expect(first).not.toHaveAttribute("data-playing");
    await first.hover();
    await expect(first).toHaveAttribute("data-playing", "");
    await page.mouse.move(2, 2);
    await expect(first).not.toHaveAttribute("data-playing");
  });

  test("the other cards fade to 60% while one is hovered, and none that holds focus does", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/focus-grid");
    const all = grid(page).locator(":scope > *");
    await all.nth(1).hover();
    await expect(all.nth(0)).toHaveCSS("opacity", "0.6");
    await expect(all.nth(1)).toHaveCSS("opacity", "1");
    await all.nth(0).getByRole("link").focus();
    await expect(all.nth(0)).toHaveCSS("opacity", "1");
    await expect(all.nth(2)).toHaveCSS("opacity", "0.6");
  });

  test("greyscale turns the others grey, or all but a circle round the pointer", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/focus-grid?dimStyle=greyscale");
    const all = grid(page).locator(":scope > *");
    await all.nth(1).hover();
    await expect(all.nth(0)).toHaveCSS("filter", "grayscale(1)");
    await openAnimation(page, "/effects/focus-grid?dimStyle=greyscale&reveal=pointer");
    const veil = grid(page).locator(":scope > [aria-hidden=true]");
    await expect(veil).toHaveCSS("opacity", "0");
    await grid(page).locator(":scope > *").nth(1).hover();
    await expect(veil).toHaveCSS("opacity", "1");
  });

  test("the caption comes in from the side the pointer enters, and is there for the keyboard", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/side-hover");
    const card = cards(page, "side-hover").first();
    const caption = card.locator("[data-slot=side-hover-caption]");
    const box = await card.boundingBox();
    if (!box) throw new Error("The card isn't on the page.");
    await page.mouse.move(box.x + box.width + 12, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width - 6, box.y + box.height / 2);
    // The first step of its way in lies off the end edge, past its soft side.
    const from = await caption.evaluate((element) => {
      const [move] = element.getAnimations();
      return String((move?.effect as KeyframeEffect | undefined)?.getKeyframes()[0]?.transform);
    });
    expect(from).toMatch(/^translate\(calc\(100% \+ [\d.]+rem\), calc\(0% \+ 0rem\)\)$/);
    await expect(caption).toHaveAttribute("data-shown", "");
    await page.mouse.move(2, 2);
    await expect(caption).not.toHaveAttribute("data-shown");
    await page.keyboard.press("Tab");
    await card.getByRole("link").focus();
    await expect(caption).toHaveAttribute("data-shown", "");
  });

  for (const style of ["beam", "electric", "star"])
    test(`the ${style} keeps 50 fps, with no long task @perf`, async ({ page }) => {
      await openAnimation(page, `/effects/edge-trace?style=${style}`);
      await expect
        .poll(() => inkOf(cards(page, "edge-trace").locator("canvas")))
        .toBeGreaterThan(50);
      // It goes round for as long as it is on screen.
      const speed = await speedWhilePlaying(cards(page, "edge-trace"), { while: "[data-trace]" });
      expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
      expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
});
