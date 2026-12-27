import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

/** Longer than any one line inside a letter, in em, so one dash can draw it whole. */
export const penLength = 5;

export const textTraceStyles = tv({
  slots: {
    root: "group/trace relative",
    // With the hover trigger this takes focus, and holds the pointer's reach.
    text: `rounded-badge ${focusRing}`,
    full: "sr-only select-none",
    word: "inline-block whitespace-nowrap",
    letter: "group/letter relative inline-block",
    // The outline starts at the letter's own baseline: one pixel there that takes no room, drawn
    // outside itself. A box of no size at all would never be painted.
    outline: "pointer-events-none -me-px inline size-px overflow-visible align-baseline",
    pen: [
      "[stroke-dasharray:var(--k-pen)] [stroke-dashoffset:var(--k-pen)]",
      "transition-[stroke-dashoffset] duration-slower ease-in-out",
      "group-data-drawn/letter:[stroke-dashoffset:0] group-data-open/letter:[stroke-dashoffset:0]",
    ],
    line: "transition-opacity duration-slow ease-standard",
    points: "opacity-0 transition-opacity duration-base group-data-open/letter:opacity-100",
    ink: "transition-opacity duration-slow ease-standard group-data-open/letter:opacity-0",
  },
  variants: {
    // Whether the letters end filled, or stay as outlines.
    fill: {
      true: { line: "opacity-0 group-data-open/letter:opacity-100" },
      false: {
        ink: "opacity-0",
        points: "group-data-drawn/letter:opacity-100",
      },
    },
    // Before the first play the letters wait unseen, only once the page is live.
    waiting: { true: { ink: "opacity-0", line: "opacity-0" } },
    still: { true: { pen: "transition-none", ink: "transition-none", line: "transition-none" } },
  },
});

/** How long the drawing takes at each speed, as a share of --duration-trace. */
export const textTraceSpeeds: Record<NonNullable<TextTraceProps["speed"]>, number> = {
  slow: 2,
  normal: 1,
  fast: 0.6,
};

export interface TextTraceProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "fine-pen"
   */
  preset?: "fine-pen" | "drafting-table" | "lantern" | "neon-sign";
  /** The text it draws. Screen readers get all of it at once. */
  text: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * Draws once when it comes into view or as the page loads, or opens letters near the pointer.
   * @default "in-view"
   */
  trigger?: "in-view" | "load" | "hover";
  /**
   * The outline: one solid line, or dashes with a small point on each corner of a letter.
   * @default "solid"
   */
  line?: "solid" | "dashed";
  /**
   * How thick the outline is, in px.
   * @default 1.5
   */
  thickness?: number;
  /**
   * Fills the letters once they are drawn. Off, they stay as outlines.
   * @default true
   */
  fill?: boolean;
  /**
   * How fast it draws: at normal speed the whole text takes --duration-trace.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
}
