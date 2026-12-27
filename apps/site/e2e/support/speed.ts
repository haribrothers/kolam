import type { Locator } from "@playwright/test";

/** What keeps the measured item moving, read inside the page. */
export interface Playing {
  /**
   * While it plays: "animations" for any running animation under the root, or a selector that
   * matches inside the root while it plays (such as `[data-petal]`, or `[data-status=streaming]`
   * on the root itself).
   */
  while: "animations" | string;
  /** A selector of the button, inside the root, that starts it again whenever it has stopped. */
  again?: string;
  /** Text that, once under the root, means it has finished for good: the window ends there. */
  until?: string;
}

export interface Speed {
  /** Frames a second while it played. */
  fps: number;
  /** The longest task while it played, in ms. */
  longest: number;
  /** How long it was measured, in ms. */
  measured: number;
}

/**
 * Frames a second and the longest task, on a processor slowed 4×, for up to five seconds while the
 * item under `root` plays. Only frames while it plays count, not its first draw: the caller starts
 * it first. Pressed `again` each time it stops, it plays the whole window; with `until` the window
 * ends early once that text shows.
 */
export async function speedWhilePlaying(root: Locator, playing: Playing): Promise<Speed> {
  const page = root.page();
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  try {
    return await root.evaluate(async (element, { while: busy, again, until }) => {
      const plays = () =>
        busy === "animations"
          ? element
              .getAnimations({ subtree: true })
              .some((animation) => animation.playState === "running")
          : element.matches(busy) || element.querySelector(busy) !== null;
      const done = () => until !== undefined && (element.textContent ?? "").includes(until);
      let longest = 0;
      let frames = 0;
      let counting = false;
      const observer = new PerformanceObserver((list) => {
        if (!counting) return;
        for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration);
      });
      observer.observe({ type: "longtask" });
      const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
      const start = await frame();
      counting = true;
      let now = start;
      // A press takes a frame or two to start it, so it isn't pressed again before then.
      let pressed = Number.NEGATIVE_INFINITY;
      while (now - start < 5_000 && !done()) {
        if (again && now - pressed > 100 && !plays()) {
          element.querySelector<HTMLElement>(again)?.click();
          pressed = now;
        }
        now = await frame();
        frames++;
      }
      counting = false;
      observer.disconnect();
      return { fps: (frames * 1000) / (now - start), longest, measured: now - start };
    }, playing);
  } finally {
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await session.detach();
  }
}
