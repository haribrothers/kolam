import { expect, type Locator, type Page } from "@playwright/test";

/** The page has hydrated: a segmented control on it has measured and placed its highlight. */
export async function hydrated(page: Page): Promise<void> {
  await expect(
    page.locator("main [data-slot=segmented-control-indicator][data-ready]").first(),
  ).toBeAttached();
}

export interface Loop {
  name: string;
  /** One lap, in milliseconds. */
  duration: number;
  /** The start offset, in milliseconds: negative when the loop starts part-way through. */
  delay: number;
  iterations: number;
  direction: string;
  state: string;
}

/** The CSS animation an element runs, or null when it runs none. */
export function loopOf(locator: Locator): Promise<Loop | null> {
  return locator.evaluate((el) => {
    const animation = el.getAnimations().find((a) => "animationName" in a) as
      | CSSAnimation
      | undefined;
    if (!animation) return null;
    const timing = animation.effect?.getTiming();
    return {
      name: animation.animationName,
      duration: Number(timing?.duration),
      delay: Number(timing?.delay),
      iterations: Number(timing?.iterations),
      direction: String(timing?.direction),
      state: getComputedStyle(el).animationPlayState,
    };
  });
}

/**
 * Holds every CSS animation under `scope` at `at` milliseconds into its own cycle, so a key state
 * of a loop can be read without waiting for it.
 */
export function holdAt(scope: Locator, at: number): Promise<void> {
  return scope.evaluate((el, time) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      if (!("animationName" in animation)) continue;
      animation.pause();
      // Counted from the start of the cycle, whatever offset the animation starts with.
      animation.currentTime = Number(animation.effect?.getTiming().delay ?? 0) + time;
    }
  }, at);
}

/** How many CSS animations run under `scope`. */
export function runningLoops(scope: Locator): Promise<number> {
  return scope.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((a) => "animationName" in a).length,
  );
}

/** One computed style of an element. */
export function styleOf(locator: Locator, property: string): Promise<string> {
  return locator.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);
}

/** Makes the page believe its tab is hidden, or shown again. */
export function setTabHidden(page: Page, hidden: boolean): Promise<void> {
  return page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}
