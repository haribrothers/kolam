import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * One lap of the running segment around the kolam line. The line is drawn with pathLength 1, so
 * an offset of 1 is one whole lap.
 */
export const kolamSpinnerKeyframes =
  "@keyframes kolam-spinner-run{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}";

export const kolamSpinnerStyles = tv({
  slots: {
    // The box keeps its size while the spinner waits, so nothing shifts when it appears.
    root: "group/kolam-spinner relative inline-flex shrink-0 align-middle",
    art: "size-full overflow-visible",
    dots: "fill-input",
    track: "fill-none stroke-border [stroke-width:1.6]",
    run: [
      "fill-none stroke-(--k-line) [stroke-linecap:round] [stroke-width:1.8]",
      // A segment about a fifth of the line, running round it once per --duration-loop.
      "[stroke-dasharray:0.18_0.82]",
      "animate-[kolam-spinner-run_var(--duration-loop)_linear_infinite]",
      // With reduced motion it keeps running, three times slower, so "working" still shows.
      "group-data-slow/kolam-spinner:[animation-duration:calc(var(--duration-loop)*3)]",
      "motion-reduce:[animation-duration:calc(var(--duration-loop)*3)]",
      "group-data-paused/kolam-spinner:[animation-play-state:paused]",
    ],
  },
  variants: {
    size: {
      "24": { root: "size-6" },
      "40": { root: "size-10" },
      "64": { root: "size-16" },
    },
  },
  defaultVariants: { size: "40" },
});

export interface KolamSpinnerProps extends Omit<ComponentProps<"span">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "small-loop" | "ink-line";
  /** 24, 40 or 64 px square. */
  size?: 24 | 40 | 64;
  /** What is loading, for screen readers ("Publishing theme"). Default "Loading". */
  label?: string;
  /** The colour of the running line: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** Milliseconds before the spinner appears, so a quick load never shows it. Default 300. */
  delay?: number;
}

/** How long a kolam spinner waits before it appears. */
export const KOLAM_SPINNER_DELAY = 300;
