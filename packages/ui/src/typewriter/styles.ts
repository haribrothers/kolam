import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** The caret blinks: on for half of each --duration-loop, off for the other half. */
export const caretKeyframes = "@keyframes kolam-caret{50%{opacity:0}}";

export const typewriterStyles = tv({
  slots: {
    root: "group/typewriter",
    full: "sr-only",
    caret: [
      "ms-0.5 inline-block h-[1em] w-0.5 translate-y-[0.125em] bg-accent",
      "animate-[kolam-caret_var(--duration-loop)_step-end_infinite]",
      "group-data-paused/typewriter:[animation-play-state:paused]",
      // The still frame: a steady caret.
      "group-data-still/typewriter:animate-none motion-reduce:animate-none",
    ],
  },
});

export interface TypewriterProps extends Omit<ComponentProps<"span">, "children"> {
  /** The text it types, one character per --duration-fast. Screen readers get all of it at once. */
  text: string;
  /** The element it renders: a span by default, or a heading or paragraph. */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
}
