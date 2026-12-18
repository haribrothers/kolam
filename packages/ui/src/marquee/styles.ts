import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

/** One pass of a copy across its own width, toward the start edge. */
export const marqueeKeyframes =
  "@keyframes kolam-marquee{to{transform:translateX(calc(var(--k-direction,-1)*100%))}}";

/** Both ends fade out to whatever is behind the strip. */
const edgeFade =
  "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]";
const edgeFadeFallback =
  "not-supports-[backdrop-filter]:[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]";

export const marqueeStyles = tv({
  slots: {
    root: ["group/marquee relative flex rounded-control", focusRing],
    // Clips and masks the strip inside the root, so the focus ring around it stays whole.
    strip: "flex min-w-0 flex-1 overflow-hidden rounded-[inherit]",
    edge: "pointer-events-none absolute inset-y-0 hidden w-[10%]",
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
    // How the strip ends on both sides. Blur and glass fade instead where the browser can't blur
    // what is behind an element.
    edges: {
      none: {},
      fade: { strip: edgeFade },
      blur: {
        strip: edgeFadeFallback,
        edge: [
          "supports-[backdrop-filter]:block",
          "[-webkit-backdrop-filter:var(--marquee-edge-filter,blur(var(--space-2)))] [backdrop-filter:var(--marquee-edge-filter,blur(var(--space-2)))]",
        ],
      },
      glass: {
        strip: edgeFadeFallback,
        edge: [
          "supports-[backdrop-filter]:block",
          "border-[color:var(--float-border-color,var(--border))]",
          "bg-[var(--float-bg,color-mix(in_oklab,var(--background)_40%,transparent))]",
          "[-webkit-backdrop-filter:var(--float-filter,blur(var(--space-2)))] [backdrop-filter:var(--float-filter,blur(var(--space-2)))]",
        ],
      },
    },
    side: {
      left: { edge: "left-0 rounded-l-[inherit]" },
      right: { edge: "right-0 rounded-r-[inherit]" },
    },
  },
  compoundVariants: [
    // The blur eases in from the strip, with no line where it starts.
    {
      edges: "blur",
      side: "left",
      class: { edge: "[mask-image:linear-gradient(to_right,black_40%,transparent)]" },
    },
    {
      edges: "blur",
      side: "right",
      class: { edge: "[mask-image:linear-gradient(to_left,black_40%,transparent)]" },
    },
    // The pane's own edge catches the light where the items slide under it.
    { edges: "glass", side: "left", class: { edge: "border-r" } },
    { edges: "glass", side: "right", class: { edge: "border-l" } },
  ],
  defaultVariants: { gap: "md", edges: "none" },
});

/** How many --duration-loop each item takes to cross: more items take longer. */
export const marqueeSpeeds: Record<NonNullable<MarqueeProps["speed"]>, number> = {
  slow: 1.5,
  normal: 1,
  fast: 0.5,
};

export interface MarqueeProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "procession"
   */
  preset?: "procession" | "slow-train" | "market-day";
  /** How fast the items cross; each speed is a share of --duration-loop per item. */
  speed?: "slow" | "normal" | "fast";
  /** Moves toward the end edge instead of the start edge. */
  reverse?: boolean;
  /** The space between items. */
  gap?: "sm" | "md" | "lg";
  /** How both ends look: hard, faded into the background, blurred or under a pane of glass. Blur and glass fade instead in browsers that can't blur what is behind an element. */
  edges?: "none" | "fade" | "blur" | "glass";
  /** Scrolling the page speeds the items up, up to four times; they ease back as it stops. */
  scrollBoost?: boolean;
  /** Names the marquee for screen readers. */
  label?: string;
}
