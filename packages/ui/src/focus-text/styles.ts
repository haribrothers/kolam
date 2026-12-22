import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const focusTextStyles = tv({
  slots: {
    root: "group/focus relative",
    text: "relative m-0",
    full: "sr-only select-none",
    line: "relative inline-block",
    word: [
      "inline-block whitespace-nowrap",
      "transition-[filter] duration-slow ease-standard",
      "group-data-blurred/focus:[filter:blur(var(--k-blur))] group-data-blurred/focus:data-sharp:[filter:blur(0)]",
    ],
    // The brackets sit over the words, and each corner is moved by script to its own place.
    frame:
      "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-base ease-standard data-on:opacity-100",
    corner: "absolute top-0 left-0 size-[0.3em] min-h-2 min-w-2 border-(--k-frame)",
    pause: "ms-2 inline-flex size-8 align-middle text-muted-foreground",
  },
});

/** How long the focus rests on each word at each speed, in --duration-tick. */
export const focusTextSpeeds: Record<NonNullable<FocusTextProps["speed"]>, number> = {
  slow: 1.8,
  normal: 1,
  fast: 0.7,
};

export interface FocusTextProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "reading-glass"
   */
  preset?: "reading-glass" | "viewfinder" | "slow-breath";
  /** The words the focus moves across. Screen readers get all of them at once. */
  text: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * Goes round again after the last word, with a button to pause it.
   * @default false
   */
  loop?: boolean;
  /**
   * How blurred the other words are, in px.
   * @default 2
   */
  blur?: number;
  /**
   * Four corner brackets that glide from word to word with the focus.
   * @default false
   */
  frame?: boolean;
  /**
   * The brackets' colour: a theme colour token, or any CSS colour.
   * @default "accent"
   */
  frameColor?: ColorToken | CssColor;
  /**
   * How long the focus rests on each word.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
  /**
   * Starts when it comes into view, or as soon as the page loads.
   * @default "in-view"
   */
  trigger?: "in-view" | "load";
}
