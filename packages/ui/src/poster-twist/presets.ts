import type { PosterTwistProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const posterTwistPresets = {
  "cinema-hall": {},
  "temple-scroll": {
    columns: 3,
    axis: "level",
    twist: 0.8,
    gap: 40,
    width: 240,
    height: 320,
    radius: 12,
    fade: 0.6,
  },
  "kite-festival": {
    axis: "slanted",
    twist: 1,
    turn: 240,
    speed: 1,
    lean: 1,
    shading: 0.8,
    perspective: 800,
    radius: 24,
  },
} as const satisfies Record<NonNullable<PosterTwistProps["preset"]>, Partial<PosterTwistProps>>;
