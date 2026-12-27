import { act } from "@testing-library/react";
import { vi } from "vitest";

/** An animation an effect started, which stays where it was put. */
export interface Played {
  node: HTMLElement;
  frames: Keyframe[];
  currentTime: number;
  cancelled: boolean;
}

/**
 * jsdom lays nothing out and runs no animations. This gives every element the sizes a test names
 * and keeps each animation an effect starts, with the share of it that the scroll position plays.
 */
export function fakeScroll({ view = 600, track = 1800, width = 1000 } = {}) {
  const played: Played[] = [];
  let top = view;
  Object.assign(HTMLElement.prototype, {
    animate(this: HTMLElement, frames: Keyframe[]) {
      const one = {
        node: this,
        frames,
        currentTime: 0,
        cancelled: false,
        pause() {},
        cancel() {
          one.cancelled = true;
        },
      };
      played.push(one);
      return one;
    },
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(track);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(view);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ top, bottom: top + track, height: track, left: 0, right: width, width }) as DOMRect,
  );
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
    run();
    return 0;
  });
  return {
    /** What is playing now. */
    playing: () => played.filter((one) => !one.cancelled),
    /** Puts the track's top this many px under the view's top, and says it scrolled. */
    scrollTo(px: number) {
      top = px;
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    },
    reset() {
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
      vi.restoreAllMocks();
    },
  };
}
