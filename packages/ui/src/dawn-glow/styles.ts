import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/**
 * The sky is three boxes wide and moves one box width in a cycle, which is also how far apart its
 * colours and bands repeat, so a cycle ends where it began. The colours and the bands pass each
 * other, so no two moments of a cycle look alike.
 */
export const glowKeyframes = [
  "@keyframes kolam-glow-bands{from{transform:translateX(-100cqw)}to{transform:translateX(0)}}",
  "@keyframes kolam-glow-colours{from{transform:translateX(100cqw)}to{transform:translateX(-100cqw)}}",
].join("");

/** The strongest the light gets; "soft" halves it. */
export const glowStrength = { normal: 0.7, soft: 0.35 } as const;

/** The colours of the sky, in the order they follow each other. */
export const glowColors = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

/** How much of the colour shows between two bands. */
export const glowGap = 0.2;

/** How the light fades with its distance from where it comes from. */
export const glowFade = [
  [0, 1],
  [0.35, 0.75],
  [0.7, 0.25],
  [1, 0],
] as const;

const moving = [
  "absolute inset-y-0 w-[300cqw]",
  "[animation-duration:calc(var(--duration-ambient)/var(--k-speed))] [animation-timing-function:linear] [animation-iteration-count:infinite]",
  "group-data-paused/glow:[animation-play-state:paused]",
  "group-data-still/glow:animate-none motion-reduce:animate-none",
];

export const dawnGlowStyles = tv({
  slots: {
    root: "group/glow relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    light: "absolute inset-0 [container-type:size]",
    bands: [...moving, "-left-[100cqw] [animation-name:kolam-glow-bands]"],
    colours: [...moving, "left-0 [animation-name:kolam-glow-colours]"],
  },
});

export interface DawnGlowProps extends ComponentProps<"div"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "first-light"
   */
  preset?: "first-light" | "misty-morning" | "evening-tide";
  /** The edge the light comes from. */
  origin?: "top" | "bottom";
  /** How the bands lean, in degrees: 90 is upright. 60 to 120. */
  angle?: number;
  /** How many bands cross the box: 2 to 6. */
  bands?: number;
  /** How strong the light is. "soft" is half of "normal". */
  intensity?: "normal" | "soft";
  /** How fast the bands drift: at 1, one cycle takes the theme's ambient duration. 0.2 to 2. */
  speed?: number;
  /** How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
