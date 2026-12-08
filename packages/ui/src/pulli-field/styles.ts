import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/**
 * One wave passing a dot: it brightens to the accent and grows, then settles back to the resting
 * dot. Each dot waits one --duration-fast per ring from the centre, so the waves ripple outward.
 */
export const pulliKeyframes =
  "@keyframes kolam-pulli{0%,24%,100%{background-color:var(--faint-foreground);transform:scale(1)}12%{background-color:var(--accent);transform:scale(1.6)}}";

export const pulliFieldStyles = tv({
  slots: {
    root: "group/pulli relative isolate overflow-hidden",
    grid: [
      "pointer-events-none absolute inset-0 -z-10 grid place-items-center",
      "grid-cols-[repeat(var(--k-columns),minmax(0,1fr))] grid-rows-[repeat(var(--k-rows),minmax(0,1fr))]",
    ],
    dot: [
      "block size-1.5 rounded-full bg-faint-foreground",
      // One cycle is two loops long; each ring starts --duration-fast after the one inside it.
      "animate-[kolam-pulli_calc(var(--duration-loop)*2)_var(--ease-in-out)_infinite]",
      "[animation-delay:calc(var(--duration-fast)*var(--k-ring))]",
      "group-data-paused/pulli:[animation-play-state:paused]",
      // The still frame: every dot at rest.
      "group-data-still/pulli:animate-none motion-reduce:animate-none",
    ],
  },
});

export interface PulliFieldProps extends ComponentProps<"div"> {
  /** Dots across. */
  columns?: number;
  /** Dots down. */
  rows?: number;
}
