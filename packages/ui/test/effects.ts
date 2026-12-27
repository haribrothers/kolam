import { vi } from "vitest";

/** Makes the system ask for reduced motion, or not. Undone by `observeScreen.reset()`. */
export function systemReduces(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
/** Everything that watches an element: an effect may ask for any part of it and for most of it. */
const watchers = new Map<Element, Set<Callback>>();
const tell = (element: Element, entry: Partial<IntersectionObserverEntry>) => {
  for (const callback of [...(watchers.get(element) ?? [])]) callback([entry]);
};

class FakeIntersectionObserver {
  constructor(private readonly callback: Callback) {}
  observe(element: Element) {
    watchers.set(element, (watchers.get(element) ?? new Set()).add(this.callback));
  }
  unobserve(element: Element) {
    watchers.get(element)?.delete(this.callback);
  }
  disconnect() {
    for (const callbacks of watchers.values()) callbacks.delete(this.callback);
  }
}

let hidden = false;
Object.defineProperty(document, "visibilityState", {
  configurable: true,
  get: () => (hidden ? "hidden" : "visible"),
});
globalThis.IntersectionObserver = FakeIntersectionObserver as never;

/**
 * jsdom has no layout, so effects never see themselves on screen. These move an element on or off
 * screen and hide or show the tab, as the effects' IntersectionObserver and visibility listener
 * would report it.
 */
export const observeScreen = {
  show(element: Element, ratio = 1) {
    tell(element, { isIntersecting: true, intersectionRatio: ratio, target: element });
  },
  hide(element: Element) {
    tell(element, { isIntersecting: false, intersectionRatio: 0, target: element });
  },
  hideTab() {
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
  },
  showTab() {
    hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
  },
  reset() {
    hidden = false;
    vi.unstubAllGlobals();
  },
};
