import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken } from "../../system/color";

/**
 * One wave passing a dot: it brightens to the crest colour and grows, then settles back to the
 * resting dot in the dot colour. Each dot waits one --duration-fast per ring from the centre, so
 * the waves ripple outward.
 */
export const pulliKeyframes =
  "@keyframes kolam-pulli{0%,24%,100%{background-color:var(--k-dot,var(--faint-foreground));transform:scale(1)}12%{background-color:var(--k-crest,var(--accent));transform:scale(1.6)}}";

export const pulliFieldStyles = tv({
  slots: {
    root: "group/pulli relative isolate overflow-hidden",
    grid: [
      "pointer-events-none absolute inset-0 -z-10 grid place-items-center [container-type:size]",
      "grid-cols-[repeat(var(--k-columns),minmax(0,1fr))] grid-rows-[repeat(var(--k-rows),minmax(0,1fr))]",
    ],
    dot: [
      "block aspect-square rounded-full bg-[color:var(--k-dot,var(--faint-foreground))]",
      // The dot size, but never so large that the dot outgrows its cell at the crest (1.6×).
      "w-[min(var(--k-dot-size,6px),100cqw/var(--k-columns)/1.6,100cqh/var(--k-rows)/1.6)]",
      // One cycle is two loops long at normal speed; each ring starts --duration-fast after the
      // one inside it. The wave speed stretches or shortens both.
      "animate-[kolam-pulli_calc(var(--duration-loop)*2*var(--k-wave,1))_var(--ease-in-out)_infinite]",
      "[animation-delay:calc(var(--duration-fast)*var(--k-ring)*var(--k-wave,1))]",
      "group-data-paused/pulli:[animation-play-state:paused]",
      // The still frame: every dot at rest.
      "group-data-still/pulli:animate-none motion-reduce:animate-none",
    ],
  },
});

/** How long a wave takes at each speed, as a share of the normal time. */
export const pulliWaveSpeeds: Record<NonNullable<PulliFieldProps["waveSpeed"]>, number> = {
  slow: 1.5,
  normal: 1,
  fast: 0.5,
};

/** The sizes a resting dot takes, in px. */
export const pulliDotSizes = { min: 2, max: 12 } as const;

export interface PulliFieldProps extends ComponentProps<"div"> {
  /** Dots across. */
  columns?: number;
  /** Dots down. */
  rows?: number;
  /** How large each resting dot is, in px: 2 to 12. A dot never grows larger than its cell. */
  dotSize?: number;
  /** The theme colour of the resting dots. */
  dotColor?: "faint-foreground" | "muted-foreground" | "border" | ColorToken;
  /** How fast the waves travel outward. */
  waveSpeed?: "slow" | "normal" | "fast";
  /** The theme colour the dots light up in as a wave passes. */
  crest?: ColorToken;
}
