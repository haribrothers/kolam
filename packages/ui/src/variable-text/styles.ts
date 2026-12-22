import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const variableTextStyles = tv({
  slots: {
    root: `relative rounded-badge ${focusRing}`,
    full: "sr-only select-none",
    word: "inline-block whitespace-nowrap",
    // The box keeps the letter's resting size; the glyph inside it is what changes.
    letter: "relative inline-block",
    glyph: "inline-block origin-center whitespace-pre",
    line: "block whitespace-nowrap",
  },
  variants: {
    pressure: { true: { root: "cursor-pointer touch-manipulation select-none" } },
    fit: { true: { root: "block w-full overflow-clip [overflow-clip-margin:.2em]" } },
  },
});

export interface VariableTextProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "warm-hand"
   */
  preset?: "warm-hand" | "soft-clay" | "tide-line" | "full-stretch";
  /** The text. Screen readers get all of it at once. */
  children: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * What the letters answer to: the pointer coming near, or pressing.
   * @default "proximity"
   */
  mode?: "proximity" | "pressure";
  /**
   * Follows the pointer, or the scroll. Touch screens always follow the scroll.
   * @default "pointer"
   */
  follow?: "pointer" | "scroll";
  /**
   * How far the pointer reaches, in px. The nearest letters change most.
   * @default 120
   */
  radius?: number;
  /**
   * Sets one line as wide as its container, and keeps it that wide as the letters change.
   * @default false
   */
  fit?: boolean;
}
