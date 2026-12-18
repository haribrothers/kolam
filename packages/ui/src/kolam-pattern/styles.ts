import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * The line drawing in, up to its share of the whole: the line is drawn with pathLength 1, so an
 * offset equal to the share hides it all.
 */
export const kolamPatternKeyframes =
  "@keyframes kolam-pattern-trace{from{stroke-dashoffset:var(--k-share)}to{stroke-dashoffset:0}}";

export const kolamPatternStyles = tv({
  slots: {
    root: "group/kolam-pattern inline-flex size-20 shrink-0",
    art: "size-full overflow-visible",
    dots: "fill-foreground",
    // The whole line, quietly, under a pattern stopped part way, so it reads as unfinished.
    track: "fill-none stroke-border [stroke-width:1.2]",
    line: [
      "fill-none stroke-(--k-line) [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.4]",
      // All of the line, or only its share when it stops part way.
      "[stroke-dasharray:var(--k-share)_1]",
      // Traced once over --duration-trace, as the trace preset draws, then it stays drawn.
      "group-data-tracing/kolam-pattern:animate-[kolam-pattern-trace_var(--duration-trace)_var(--ease-in-out)_both]",
      "group-data-still/kolam-pattern:animate-none motion-reduce:animate-none",
    ],
  },
});

/** How much of its line a pattern draws: all of it, or a quarter when it stops part way. */
export const kolamPatternShares = { finished: 1, unfinished: 0.25 } as const;

export interface KolamPatternProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lotus-pond"
   */
  preset?: "lotus-pond" | "morning-sikku" | "low-tide" | "half-drawn";
  /** The pattern drawn on its pulli dots: a lotus, a sikku or a wave. */
  name?: "lotus" | "sikku" | "wave";
  /**
   * Trace the line once over --duration-trace when it mounts, then keep it drawn. Only the first
   * pattern on a page traces; later ones render already drawn.
   */
  animate?: boolean;
  /** Draw a quarter of the line and stop there, as in an empty state. */
  unfinished?: boolean;
  /** The colour of the line: a theme colour, or any CSS colour. The dots are always in the foreground colour. */
  lineColor?: ColorToken | CssColor;
}
