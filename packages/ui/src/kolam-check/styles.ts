import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/** A line drawing in: each line is drawn with pathLength 1, so an offset of 1 hides it all. */
export const kolamCheckKeyframes =
  "@keyframes kolam-check-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}";

/** How long the loop takes, then the tick: the trace tokens, read from the page. */
export const kolamCheckTiming = {
  loop: { token: "--duration-slower", fallback: 480 },
  tick: { token: "--duration-base", fallback: 200 },
} as const;

export const kolamCheckStyles = tv({
  slots: {
    root: "group/kolam-check relative inline-flex shrink-0 align-middle",
    art: "size-full overflow-visible",
    line: [
      "fill-none stroke-success [stroke-dasharray:1] [stroke-linecap:round] [stroke-linejoin:round]",
      // The still frame: both lines drawn.
      "group-data-still/kolam-check:animate-none motion-reduce:animate-none",
    ],
    // The loop traces round the dots in --duration-slower,
    loop: "[stroke-width:1.8] animate-[kolam-check-draw_var(--duration-slower)_var(--ease-in-out)_both]",
    // then the tick draws in --duration-base.
    tick: "[stroke-width:2.2] animate-[kolam-check-draw_var(--duration-base)_var(--ease-in-out)_var(--duration-slower)_both]",
    announced: "sr-only",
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

export interface KolamCheckProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "finished"
   */
  preset?: "finished" | "small-tick" | "grand-finish";
  /** 24, 40 or 64 px square. */
  size?: 24 | 40 | 64;
  /** What finished, announced once when the check is drawn ("Theme published"). Default "Done". */
  label?: string;
}
