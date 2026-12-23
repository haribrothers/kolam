import type { PulliGlobeProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliGlobePresets = {
  "trade-winds": {},
  "night-lamps": {
    dotSize: 1.5,
    speed: "normal",
    tilt: 24,
    rim: 1,
    farSide: 0,
    arcHeight: 0.2,
    arcSpeed: "slow",
    pointShape: "ring",
    arcColor: "chart-4",
  },
  "quiet-world": {
    dotSize: 3,
    landOnly: false,
    rim: 0,
    farSide: 0,
    arcHeight: 0.12,
    arcSpeed: "still",
    arcColor: "foreground",
  },
  "lotus-ports": {
    dotSize: 4,
    tilt: -4,
    rim: 0.35,
    farSide: 0.35,
    arcHeight: 0.6,
    pointShape: "lotus",
    dotColor: "chart-2",
  },
} as const satisfies Record<NonNullable<PulliGlobeProps["preset"]>, Partial<PulliGlobeProps>>;
