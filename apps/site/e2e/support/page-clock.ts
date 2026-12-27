import { type Page, test } from "@playwright/test";

/**
 * A page's own clock, for the tests that look at what a canvas draws.
 *
 * On a computer without a graphics card one frame can take longer than a click's whole effect, so a
 * test would only ever see it before or after. With `unhurried` the page's clock moves by at most
 * `longest` between two frames: late frames make an effect slower, and never skip a part of it. On
 * a computer that keeps up nothing changes.
 *
 * It is just short of the frame a background calls late, so none comes down to a smaller canvas
 * halfway through a test, where its pictures could no longer be compared.
 */
const longest = 33;

type PageWithClock = Window & { pageClock?: { stop: number; now: () => number } };

/** Gives every page opened after this the slower clock. A test of the speed itself keeps the real one. */
export async function unhurried(page: Page) {
  if (test.info().title.includes("@perf")) return;
  await page.addInitScript((most) => {
    const page = window as PageWithClock;
    if (page.pageClock) return;
    const real = performance.now.bind(performance);
    const next = window.requestAnimationFrame.bind(window);
    let [frame, clock] = [real(), real()];
    const held = { stop: Number.POSITIVE_INFINITY, now: () => clock };
    page.pageClock = held;
    performance.now = () =>
      Math.min(held.stop, clock + Math.min(most, Math.max(0, real() - frame)));
    window.requestAnimationFrame = (draw) =>
      next((at) => {
        // The callbacks of one frame all get one time.
        if (at > frame) {
          clock = Math.min(held.stop, clock + Math.min(most, at - frame));
          frame = at;
        }
        draw(clock);
      });
  }, longest);
}

/** Waits until `ms` have passed on the page's own clock. */
export const passes = (page: Page, ms: number) =>
  page.evaluate(
    (time) =>
      new Promise<void>((done) => {
        let start: number | undefined;
        const look = (now: number) => {
          start ??= now;
          if (now - start >= time) done();
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
    ms,
  );

/** Stops the page's own clock where it is. */
const hold = (page: Page) =>
  page.evaluate(() => {
    const { pageClock } = window as PageWithClock;
    if (!pageClock) throw new Error("This page has no clock of its own.");
    pageClock.stop = pageClock.now();
  });

/** Moves a stopped clock on by exactly `ms`, and draws the moment it stops at. */
const moveOn = (page: Page, ms: number) =>
  page.evaluate(
    (time) =>
      new Promise<void>((done) => {
        const { pageClock } = window as PageWithClock;
        if (!pageClock) return done();
        const until = pageClock.stop + time;
        pageClock.stop = until;
        // One more frame draws the moment it stopped at.
        const wait = () =>
          requestAnimationFrame((now) => {
            if (now >= until) requestAnimationFrame(() => done());
            else wait();
          });
        wait();
      }),
    ms,
  );

/**
 * Does something, such as a click, and looks at the page exactly `ms` later on its own clock. The
 * clock stands still while the picture is taken, however long that takes, and then runs on. Several
 * steps, such as the moves of a sweep, each get `ms`.
 */
export async function lookAfter<T>(
  page: Page,
  act: (() => Promise<unknown>) | readonly (() => Promise<unknown>)[],
  ms: number,
  look: () => T,
) {
  await hold(page);
  for (const step of typeof act === "function" ? [act] : act) {
    await step();
    await moveOn(page, ms);
  }
  const seen = await look();
  await page.evaluate(() => {
    const { pageClock } = window as PageWithClock;
    if (pageClock) pageClock.stop = Number.POSITIVE_INFINITY;
  });
  return seen;
}
