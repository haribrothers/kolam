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

/** How long one character takes at each speed, in --duration-fast. */
export const typewriterSpeeds: Record<NonNullable<TypewriterProps["speed"]>, number> = {
  slow: 2,
  normal: 1,
  fast: 0.5,
};

export interface TypewriterProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "letter"
   */
  preset?: "letter" | "slow-hand" | "telegram";
  /** The text it types, one character per --duration-fast. Screen readers get all of it at once. */
  text: string;
  /** The element it renders: a span by default, or a heading or paragraph. */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /** How fast it types: slow takes twice as long per character, fast half as long. */
  speed?: "slow" | "normal" | "fast";
  /** Shows the blinking caret after the typed text. */
  caret?: boolean;
}
