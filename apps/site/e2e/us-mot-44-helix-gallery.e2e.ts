import { expect, type Locator, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { setTabHidden } from "./support/scene";
import { speedWhilePlaying } from "./support/speed";
import {
  dragBy,
  expectFingerScrollsPage,
  inStage,
  scrollStageUntil,
  stageScroll,
} from "./support/stage-scroll";

/** The helix gallery: its climb, the hand, the scroll, focus and what stops it. */

const front = (helix: Locator) => helix.locator("[data-front]").first();

/** Whether the cards move between one frame and the third after it. */
const moves = (helix: Locator) =>
  front(helix).evaluate(async (node) => {
    const before = getComputedStyle(node).transform;
    for (let frame = 0; frame < 3; frame++) {
      await new Promise((done) => requestAnimationFrame(done));
    }
    return getComputedStyle(node).transform !== before;
  });

test.describe("US-MOT-44 Helix gallery", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("it climbs by itself, rests under the pointer and goes on after it", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery");
    await page.mouse.move(2, 2);
    const helix = inStage(page, "helix-gallery");
    await expect(helix).toHaveAttribute("data-playing", "");
    await expect.poll(() => moves(helix)).toBe(true);
    await helix.getByRole("group", { name: "Cards" }).hover();
    await expect(helix).not.toHaveAttribute("data-playing");
    await expect.poll(() => moves(helix)).toBe(false);
    await page.mouse.move(2, 2);
    await expect(helix).toHaveAttribute("data-playing", "");
  });

  test("a drag turns it and it settles on a card", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery?move=drag");
    const helix = inStage(page, "helix-gallery");
    await expect.poll(() => moves(helix)).toBe(false);
    const caption = helix.locator("[data-front] img").first();
    const before = await caption.getAttribute("src");
    await dragBy(page, helix.getByRole("group", { name: "Cards" }), -260);
    await expect.poll(() => caption.getAttribute("src")).not.toBe(before);
    await expect.poll(() => moves(helix)).toBe(false);
  });

  test("the arrow keys move it one card and say which", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery?move=drag");
    const helix = inStage(page, "helix-gallery");
    await expect.poll(() => moves(helix)).toBe(false);
    const cards = helix.getByRole("group", { name: "Cards" });
    await cards.focus();
    const before = await helix.locator("[data-front] img").first().getAttribute("src");
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(() => helix.locator("[data-front] img").first().getAttribute("src"))
      .not.toBe(before);
    await expect(helix.locator("[aria-live=polite]")).not.toBeEmpty();
    await expect(cards).toBeFocused();
  });

  test("the scroll turns it", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery?preset=wide-well&move=scroll");
    const helix = inStage(page, "helix-gallery");
    await scrollStageUntil(page, helix, 200);
    await expect.poll(() => moves(helix)).toBe(false);
    // It settles on a card again, so the card is what changes, not where the front one stands.
    const picture = front(helix).locator("img");
    const before = await picture.getAttribute("src");
    await stageScroll(page).evaluate((box) => {
      box.scrollTop += 160;
    });
    await expect.poll(() => picture.getAttribute("src")).not.toBe(before);
  });

  test("it stops in a hidden tab", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery");
    await page.mouse.move(2, 2);
    const helix = inStage(page, "helix-gallery");
    await expect(helix).toHaveAttribute("data-playing", "");
    await setTabHidden(page, true);
    await expect(helix).not.toHaveAttribute("data-playing");
    await expect.poll(() => moves(helix)).toBe(false);
    await setTabHidden(page, false);
    await expect(helix).toHaveAttribute("data-playing", "");
  });

  test("nothing moves under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/helix-gallery");
    const helix = inStage(page, "helix-gallery");
    await expect(helix).toHaveAttribute("data-still", "");
    expect(await moves(helix)).toBe(false);
    await expect(helix.getByRole("button", { name: "Pause" })).toHaveCount(0);
  });

  test("keeps 50 fps with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery");
    await page.mouse.move(2, 2);
    const helix = inStage(page, "helix-gallery");
    await expect(helix).toHaveAttribute("data-playing", "");
    const speed = await speedWhilePlaying(helix, { while: "[data-playing]" });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-44 Helix gallery on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger that moves up over it scrolls the page", async ({ page }) => {
    await openAnimation(page, "/effects/helix-gallery");
    const cards = inStage(page, "helix-gallery").getByRole("group", { name: "Cards" });
    await expectFingerScrollsPage(page, cards);
  });
});
