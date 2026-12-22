import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const wordCycleStyles = tv({
  slots: {
    root: "relative whitespace-nowrap",
    current: "sr-only select-none",
    // The window the words pass through. Its soft edges sit outside the letters, and a mask,
    // unlike clipped overflow, keeps the word on the sentence's baseline.
    window:
      "relative -my-[.2em] -mx-[.1em] inline-grid px-[.1em] py-[.2em] [mask-image:linear-gradient(transparent,currentColor_.2em,currentColor_calc(100%-.2em),transparent)]",
    word: "col-start-1 row-start-1 inline-block",
    // The word on its way out keeps its place but no longer takes up room.
    leaving: "pointer-events-none absolute top-[.2em] left-[.1em] rtl:right-[.1em] rtl:left-auto",
    // With a steady width every word holds the window open.
    spare: "invisible col-start-1 row-start-1",
    piece: "inline-block whitespace-pre",
    pause: "ms-1 inline-flex size-7 align-middle text-muted-foreground",
  },
});

export interface WordCycleProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "turnstile"
   */
  preset?: "turnstile" | "bead-curtain" | "steady-lane";
  /** The words it shows in turn. */
  words: readonly string[];
  /**
   * How long each word stays, in seconds.
   * @default 2.4
   */
  interval?: number;
  /**
   * Keeps the width of the widest word, so nothing after it moves.
   * @default false
   */
  stableWidth?: boolean;
  /**
   * Moves the word as one, or letter after letter.
   * @default "word"
   */
  by?: "word" | "letter";
}
