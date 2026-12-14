import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

/** One pass of a copy across its own width, toward the start edge. */
export const marqueeKeyframes =
  "@keyframes kolam-marquee{to{transform:translateX(calc(var(--k-direction,-1)*100%))}}";

export const marqueeStyles = tv({
  slots: {
    root: ["group/marquee relative flex overflow-hidden rounded-control", focusRing],
    track: [
      "flex min-w-full shrink-0 items-center justify-around",
      "animate-[kolam-marquee_var(--k-marquee-duration)_linear_infinite] rtl:[--k-direction:1]",
      // Pauses under the pointer, while focus is inside, off screen and in a hidden tab.
      "group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]",
      "group-data-paused/marquee:[animation-play-state:paused]",
      // The still frame: both copies side by side, where the loop starts and ends.
      "group-data-still/marquee:animate-none motion-reduce:animate-none",
    ],
  },
  variants: {
    reverse: { true: { track: "[animation-direction:reverse]" } },
    // The same space sits between items and after the last, so the loop never jumps.
    gap: {
      sm: { track: "gap-(--space-4) pe-(--space-4)" },
      md: { track: "gap-(--space-8) pe-(--space-8)" },
      lg: { track: "gap-(--space-12) pe-(--space-12)" },
    },
    // Both edges fade out, so items slide in and out of view softly.
    fadeEdges: {
      true: {
        root: "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
      },
    },
  },
  defaultVariants: { gap: "md" },
});

/** How many --duration-loop each item takes to cross: more items take longer. */
export const marqueeSpeeds: Record<NonNullable<MarqueeProps["speed"]>, number> = {
  slow: 1.5,
  normal: 1,
  fast: 0.5,
};

export interface MarqueeProps extends ComponentProps<"div"> {
  /** How fast the items cross; each speed is a share of --duration-loop per item. */
  speed?: "slow" | "normal" | "fast";
  /** Moves toward the end edge instead of the start edge. */
  reverse?: boolean;
  /** The space between items. */
  gap?: "sm" | "md" | "lg";
  /** Fades the items out at both edges. */
  fadeEdges?: boolean;
  /** Names the marquee for screen readers. */
  label?: string;
}
