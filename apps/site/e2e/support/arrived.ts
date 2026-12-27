import type { Page } from "@playwright/test";

/**
 * Waits until what plays once has played, for up to three seconds, so a check sees text as it is
 * read and not half faded in. Words that brighten as they are scrolled to are shown as read.
 */
export const arrived = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const until = performance.now() + 3_000;
    // An entrance starts once the page has seen that it is in view.
    for (let count = 0; count < 4; count++) await frame();
    const coming = () =>
      document
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            animation.timeline instanceof DocumentTimeline &&
            animation.effect?.getComputedTiming().iterations !== Number.POSITIVE_INFINITY,
        );
    while (coming() && performance.now() < until) await frame();
    for (const word of document.querySelectorAll<HTMLElement>("[data-read-word]"))
      word.style.animation = "none";
  });
