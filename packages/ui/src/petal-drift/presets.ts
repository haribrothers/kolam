import type { PetalDriftProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const petalDriftPresets = {
  "wedding-morning": {},
  "marigold-garland": {
    petals: "marigold",
    count: 90,
    size: 42,
    sway: 0.35,
    wind: 0,
  },
  "jasmine-evening": {
    petals: "jasmine",
    count: 50,
    size: 46,
    sway: 0.7,
    speed: 0.6,
    jasmineColor: "chart-2",
  },
  "rose-water": {
    petals: "marigold",
    count: 70,
    color: "chart-5",
    color2: "accent",
    wind: 0.6,
    sway: 0.8,
    speed: 1.4,
    size: 32,
  },
} as const satisfies Record<NonNullable<PetalDriftProps["preset"]>, Partial<PetalDriftProps>>;
