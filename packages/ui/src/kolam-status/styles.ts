import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * The glyph's four states, drawn by one set of lines that change in place. Every line has
 * pathLength 1, so an offset of 1 hides it and 0 draws it all. Idle: the lotus loop rests round its
 * dots. Working: the loop dims and a segment runs round it once per --duration-loop. Done: the
 * petals fade, the outer loop traces in the success colour over --duration-slower and the tick
 * draws inside it over --duration-base. Error: the same loop in the danger colour, and a cross.
 * With reduced motion (`data-still`) nothing traces: each line fades in or out over
 * --duration-fast, and the running segment turns three times slower.
 */
export const kolamStatusCss = [
  "@keyframes kolam-status-run{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}",
  "[data-slot=kolam-status] :is(.k-dot,.k-petal,.k-run,.k-ring,.k-mark){fill:none;stroke-linecap:round;stroke-linejoin:round;transition:opacity var(--duration-fast) var(--ease-standard),stroke var(--duration-slow) var(--ease-standard),stroke-dashoffset var(--duration-slower) var(--ease-in-out)}",
  "[data-slot=kolam-status] .k-dot{fill:var(--faint-foreground);stroke:none}",
  "[data-slot=kolam-status] .k-petal{stroke:var(--muted-foreground);stroke-width:1.6}",
  "[data-slot=kolam-status] .k-run{stroke:var(--k-line);stroke-width:1.9;stroke-dasharray:.18 .82;opacity:0;animation:kolam-status-run var(--duration-loop) linear infinite paused}",
  "[data-slot=kolam-status] .k-ring{stroke-width:1.9;stroke-dasharray:1;stroke-dashoffset:1;stroke:var(--k-end)}",
  "[data-slot=kolam-status] .k-mark{stroke-width:2.3;stroke-dasharray:1;stroke-dashoffset:1;stroke:var(--k-end);opacity:0;transition-duration:var(--duration-fast),var(--duration-slow),var(--duration-base);transition-delay:0s}",
  // Working: the loop steps back and the segment runs.
  "[data-status=working] .k-petal{stroke:var(--border)}",
  "[data-status=working] .k-run{opacity:1;animation-play-state:running}",
  "[data-status=working][data-paused] .k-run{animation-play-state:paused}",
  // Done and error: the petals go, the ring traces, then its mark.
  ":is([data-status=done],[data-status=error]) :is(.k-petal,.k-dot){opacity:0}",
  ":is([data-status=done],[data-status=error]) .k-ring{stroke-dashoffset:0}",
  "[data-status=done] .k-tick,[data-status=error] .k-cross{opacity:1;stroke-dashoffset:0;transition-delay:0s,0s,calc(var(--duration-slower)*.8)}",
  // Reduced motion: lines fade in and out where they would trace.
  "[data-slot=kolam-status][data-still] :is(.k-ring,.k-mark){stroke-dashoffset:0;opacity:0;transition-delay:0s}",
  "[data-slot=kolam-status][data-still]:is([data-status=done],[data-status=error]) .k-ring,[data-still][data-status=done] .k-tick,[data-still][data-status=error] .k-cross{opacity:1}",
  "[data-slot=kolam-status][data-still] .k-run{animation-duration:calc(var(--duration-loop)*3)}",
].join("");

export const kolamStatusStyles = tv({
  slots: {
    root: "relative inline-flex shrink-0 align-middle",
    art: "size-full overflow-visible",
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

export interface KolamStatusProps extends Omit<ComponentProps<"span">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "publishing" | "published" | "failed";
  /**
   * Where the task is: `idle` a still kolam loop, `working` a turning line, `done` a check drawn in
   * the success colour, `error` a cross in the danger colour.
   * @default "idle"
   */
  status?: "idle" | "working" | "done" | "error";
  /**
   * 40, 24 or 64 px square.
   * @default 40
   */
  size?: 40 | 24 | 64;
  /**
   * What is happening, announced once each time it changes ("Publishing", then "Published").
   * Nothing is announced while it is empty.
   * @default ""
   */
  label?: string;
  /**
   * The colour of the turning line while it works: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
}
