// What the effects that draw where the pointer goes share: whether there is a fine pointer to
// follow, a clock that runs only while something moves, and word of a change of theme. The registry
// build inlines what an effect uses, so each installed file stays self-contained.
import { useSyncExternalStore } from "react";

const coarse = "(pointer: coarse)";
const coarseQuery = () => (typeof matchMedia === "function" ? matchMedia(coarse) : undefined);
const onCoarse = (onChange: () => void) => {
  const query = coarseQuery();
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
};

/** True on a touch screen, whose finger covers what an effect would draw under a pointer. */
export const useCoarsePointer = (): boolean =>
  useSyncExternalStore(
    onCoarse,
    () => coarseQuery()?.matches === true,
    () => false,
  );

export interface FrameClock {
  /** Starts the frames, if they aren't running. */
  wake(): void;
  stop(): void;
}

/**
 * Runs `step` once a frame with the seconds since the last one, until it returns false. A frame
 * that comes very late counts as a short one, so nothing jumps after a pause.
 */
export const frameClock = (step: (seconds: number) => boolean): FrameClock => {
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    const seconds = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    frame = 0;
    if (step(seconds)) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  return {
    wake() {
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    },
  };
};

/** Runs `onChange` when the page's theme or colour mode changes. Returns its clean-up. */
export const watchTheme = (onChange: () => void): (() => void) => {
  const theme = new MutationObserver(onChange);
  theme.observe(document.documentElement, {
    attributes: true,
    subtree: true,
    attributeFilter: ["data-mode", "data-theme"],
  });
  const scheme = coarseQuery() && matchMedia("(prefers-color-scheme: dark)");
  scheme?.addEventListener("change", onChange);
  return () => {
    theme.disconnect();
    scheme?.removeEventListener("change", onChange);
  };
};
