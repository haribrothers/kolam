import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** One streak's flight, then an empty sky until its next. */
export const streakKeyframes =
  "@keyframes kolam-streak{from{opacity:0;transform:rotate(var(--k-angle)) translateX(0)}6%,20%{opacity:1}30%,to{opacity:0;transform:rotate(var(--k-angle)) translateX(var(--k-fly))}}";

export const starStreaksStyles = tv({
  slots: {
    root: "group/streaks relative isolate overflow-hidden",
    sky: "pointer-events-none absolute inset-0 -z-10",
    // On right-to-left pages the sky is mirrored, so the streaks still fly the way the text reads.
    layer: "absolute inset-0 [container-type:size] rtl:-scale-x-100",
    streak: [
      "absolute h-(--k-thick) w-(--k-long) origin-right rounded-full",
      "bg-linear-to-r from-transparent via-(--k-tail-color) via-70% to-(--k-color)",
      "top-(--k-y) left-[calc(var(--k-x)-var(--k-long))]",
      // The still frame: each streak somewhere along its flight.
      "[transform:rotate(var(--k-angle))_translateX(calc(var(--k-fly)*var(--k-held)))]",
      "animate-[kolam-streak_var(--k-every)_linear_infinite] [animation-delay:calc(var(--k-every)*var(--k-ahead))]",
      "group-data-paused/streaks:[animation-play-state:paused]",
      "group-data-still/streaks:animate-none motion-reduce:animate-none",
      // A touch screen gets half of them.
      "pointer-coarse:even:hidden",
    ],
  },
});

/** One streak: where it starts, as shares of the sky, how often it flies and where it begins. */
export interface Streak {
  x: number;
  y: number;
  /** Its time between flights, as a share of the ambient duration. */
  every: number;
  /** How far into that time it starts, 0 to 1. */
  ahead: number;
  /** Where along its flight it is held in the still frame, 0 to 1. */
  held: number;
  /** Its length, as a share of `length`. */
  long: number;
}

/** How far a streak flies, as a share of the sky's longer side. */
export const streakFlight = 0.75;

/** A share from 0 to 1, the same on every render. */
const scatter = (index: number, salt: number) => {
  const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/**
 * The sky's streaks, for an angle in degrees. No two take the same time between flights, so they
 * cross at intervals that never fall into a pattern. They are the same on every render.
 */
export const streaksOf = (count: number, angle: number): Streak[] => {
  const [across, down] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  return Array.from({ length: Math.round(Math.min(40, Math.max(4, count))) }, (_, index) => ({
    // Upwind of the sky, however they slant, so together they cover all of it.
    x: -0.6 * across + scatter(index, 1) * (1 + 0.4 * across),
    y: -0.6 * down + scatter(index, 2) * (1 + 0.2 * down),
    every: 0.35 + scatter(index, 3) * 0.55,
    ahead: scatter(index, 4),
    held: 0.15 + scatter(index, 5) * 0.6,
    long: 0.6 + scatter(index, 6) * 0.4,
  }));
};

export interface StarStreaksProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "clear-night"
   */
  preset?: "clear-night" | "first-rain" | "diwali-sky";
  /** How many streaks take turns: 4 to 40. A touch screen gets half. */
  count?: number;
  /** How steeply they fall, in degrees from level: 10 to 80. */
  angle?: number;
  /** How long the longest streak is, in px: 40 to 320. */
  length?: number;
  /** How thick a streak is, in px: 1 to 4. */
  width?: number;
  /** The colour of a streak's head: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The colour its tail fades through: a theme colour, or any CSS colour. */
  tailColor?: ColorToken | CssColor;
  /** How fast they fly, and how often: 0.5 to 2. */
  speed?: number;
  /** How far the streaks are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the streaks take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}
