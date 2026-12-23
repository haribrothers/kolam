import type { RefCallback, RefObject } from "react";

export interface HideOnScrollOptions {
  /**
   * Ready-made settings by name. Any option set beside it wins over the preset's own.
   * @default "quiet-lintel"
   */
  preset?: "quiet-lintel" | "soft-veil" | "tent-flap" | "long-read" | "tide-bar";
  /**
   * How far down the reader is before it hides, in px.
   * @default 64
   */
  offset?: number;
  /**
   * How it leaves: it slides out of view, fades as it lifts, or folds away on its edge.
   * @default "slide"
   */
  exit?: "slide" | "fade" | "fold";
  /**
   * The edge it sits at and leaves by: a header's top, or the bottom for a bar of tabs.
   * @default "top"
   */
  edge?: "top" | "bottom";
  /**
   * @default "normal"
   */
  speed?: "normal" | "slow" | "fast";
  /** What scrolls, when the header isn't inside it. Left out, it is the nearest one round it, or the page. */
  container?: RefObject<HTMLElement | null>;
}

export interface HideOnScroll<T extends HTMLElement> {
  /** Goes on the header. */
  ref: RefCallback<T>;
  /** Whether it is out of view. */
  hidden: boolean;
}
