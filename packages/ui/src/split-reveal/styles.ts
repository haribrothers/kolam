import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const splitRevealStyles = tv({
  slots: {
    root: "group/reveal relative",
    full: "sr-only select-none",
    // A word never breaks across lines, and its letters stay together inside it.
    word: "relative isolate inline-block whitespace-nowrap",
    letter: "relative isolate inline-block",
    // Hidden only while it waits for its turn, once the page is live.
    ink: "inline-block group-data-waiting/reveal:opacity-0",
    // A copy of the piece in a chart colour, behind it, that shows only on the way in.
    echo: "pointer-events-none absolute inset-0 -z-10 select-none opacity-0 before:content-[attr(data-text)]",
  },
});

/** How long each step takes at each speed, against the motion tokens. */
export const splitRevealSpeeds: Record<NonNullable<SplitRevealProps["speed"]>, number> = {
  slow: 1.8,
  normal: 1,
  fast: 0.6,
};

/** Pieces past this one arrive with it, so a long text never keeps the reader waiting. */
export const splitRevealMost = 60;

export interface SplitRevealProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "sunrise"
   */
  preset?: "sunrise" | "morning-mist" | "folding-screen" | "temple-echo" | "bead-string";
  /** The text it reveals. Screen readers get all of it at once. */
  text: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * What arrives one after another. Scripts whose letters join move as whole words.
   * @default "word"
   */
  by?: "word" | "letter" | "line";
  /**
   * How each piece arrives: rising 12 px, sharpening from a blur, folding down from its top edge,
   * or with two echoes that settle into it.
   * @default "rise"
   */
  effect?: "rise" | "blur" | "fold" | "echo";
  /**
   * Plays once when it comes into view, or as soon as the page loads.
   * @default "in-view"
   */
  trigger?: "in-view" | "load";
  /**
   * Which piece goes first.
   * @default "start"
   */
  order?: "start" | "end" | "centre";
  /**
   * How fast it plays: at normal speed each piece follows the last by --stagger.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
}
