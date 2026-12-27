import { expect, type Locator, type Page } from "@playwright/test";

/** Scrolling and dragging inside a playground's preview, for the carousels and scroll effects. */

/** The box of the preview that scrolls. */
export const stageScroll = (page: Page) => page.getByTestId("stage-scroll");

/** The previewed item itself. */
export const inStage = (page: Page, name: string) =>
  stageScroll(page).locator(`[data-slot=${name}]`).first();

/** Where an element is, once it is on the page. */
export async function boxOf(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The element isn't on the page.");
  return box;
}

/** Two frames, so what follows the scroll has been drawn. */
const drawn = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** Scrolls the preview to `top` px and waits until that is drawn. */
export async function scrollStageTo(page: Page, top: number) {
  await stageScroll(page).evaluate((box, to) => {
    box.scrollTop = to;
  }, top);
  await drawn(page);
}

/** Scrolls the preview until `element`'s top is `below` px under the top of the preview. */
export async function scrollStageUntil(page: Page, element: Locator, below = 0) {
  await element.evaluate((node, gap) => {
    const box = node.closest("[data-testid=stage-scroll]");
    if (!box) throw new Error("The element isn't in the preview.");
    box.scrollTop += node.getBoundingClientRect().top - box.getBoundingClientRect().top - gap;
  }, below);
  await drawn(page);
}

/** Drags from the middle of an element; `hold` rests before letting go, so nothing is thrown. */
export async function dragBy(page: Page, element: Locator, dx: number, hold = true) {
  const box = await boxOf(element);
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 10 });
  if (hold) {
    // A hand that has come to rest throws nothing: its last moves are too long ago to count.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    await page.mouse.move(x + dx, y + 1);
  }
  await page.mouse.up();
}

/** How far the page and the preview have scrolled, together. */
const scrolledBy = (page: Page) =>
  stageScroll(page).evaluate((box) => window.scrollY + box.scrollTop);

/**
 * Puts a finger down, moves it `by` px up the screen and lifts it, as touches the browser scrolls
 * from. Its own ready-made scroll gesture moves nothing on Linux.
 */
export async function fingerUp(page: Page, x: number, y: number, by: number) {
  const session = await page.context().newCDPSession(page);
  const at = (up: number) => [{ x, y: y - up }];
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  const steps = 10;
  for (let step = 1; step <= steps; step += 1) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: at((by * step) / steps),
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
}

/**
 * Moves a finger up the screen over an element and checks that it scrolls. On a phone a preview
 * may have a few px of its own to scroll, and a finger moves those before it moves the page.
 */
export async function expectFingerScrollsPage(page: Page, element: Locator) {
  await element.scrollIntoViewIfNeeded();
  const box = await boxOf(element);
  const before = await scrolledBy(page);
  await fingerUp(page, box.x + box.width / 2, box.y + box.height / 2, 200);
  await expect.poll(() => scrolledBy(page)).toBeGreaterThan(before + 10);
}

/** Takes scroll-driven animations away, as in a browser that hasn't got them. */
export const withoutTimelines = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ["ScrollTimeline", "ViewTimeline"]) Reflect.deleteProperty(window, name);
  });
