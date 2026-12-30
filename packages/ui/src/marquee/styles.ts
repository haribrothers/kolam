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
    // The bent row reaches above and below the strip, so it lies outside its clipping.
    sheet: [
      "pointer-events-none absolute inset-x-0 hidden select-none",
      "group-data-drawn/marquee:block group-has-[[data-track]_:focus-visible]/marquee:hidden",
    ],
    edge: "pointer-events-none absolute inset-y-0 hidden w-[10%]",
    track: [
      "flex min-w-full shrink-0 items-center justify-around",
      "animate-[kolam-marquee_var(--k-marquee-duration)_linear_infinite] rtl:[--k-direction:1]",
      // Pauses under the pointer, while focus is inside, off screen and in a hidden tab.
      "group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]",
      "group-data-paused/marquee:[animation-play-state:paused] group-data-dragging/marquee:[animation-play-state:paused]",
      // The still frame: both copies side by side, where the loop starts and ends.
      "group-data-still/marquee:animate-none motion-reduce:animate-none",
    ],
  },
  variants: {
    drag: {
      true: {
        root: [
          "cursor-grab touch-pan-y select-none [-webkit-touch-callout:none]",
          "data-dragging:cursor-grabbing",
        ],
      },
    },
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
      // Until the row is drawn, and wherever it can't be, both ends fade. A link inside that has the
      // keyboard's focus shows the real row, with its focus ring.
      bend: {
        strip: `group-not-data-drawn/marquee:${edgeFade}`,
        track:
          "group-data-drawn/marquee:opacity-0 group-has-[[data-track]_:focus-visible]/marquee:opacity-100",
      },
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

/** How far above and below the strip its bent ends reach at the most, as a share of its height. */
export const bendRoom = 0.95;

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
  preset?: "procession" | "slow-train" | "market-day" | "river-bend";
  /** How fast the items cross; each speed is a share of --duration-loop per item. */
  speed?: "slow" | "normal" | "fast";
  /** Moves toward the end edge instead of the start edge. */
  reverse?: boolean;
  /** The space between items. */
  gap?: "sm" | "md" | "lg";
  /** How both ends look: hard, faded into the background, blurred, under a pane of glass, or bending like a row that passes under a thick lens. Bend needs images as items and fades with anything else; leave about half the row's height free above and below it. Blur and glass fade instead in browsers that can't blur what is behind an element. */
  edges?: "none" | "fade" | "blur" | "glass" | "bend";
  /** With edges="bend", how far the ends bend, 0.1 to 1. */
  bend?: number;
  /** With edges="bend", which way they go: one down and one up, both up or both down. */
  bendShape?: "twist" | "rise" | "fall";
  /** With edges="bend", how far in from each end the row bends, as a share of its width, 0.1 to 0.5. */
  bendReach?: number;
  /** With edges="bend", how far the colours part where it bends, 0 to 1. */
  fringe?: number;
  /** The strip can be dragged and flung, and the Left and Right keys push it. */
  drag?: boolean;
  /** Scrolling the page speeds the items up, up to four times; they ease back as it stops. */
  scrollBoost?: boolean;
  /** Names the marquee for screen readers. */
  label?: string;
}
