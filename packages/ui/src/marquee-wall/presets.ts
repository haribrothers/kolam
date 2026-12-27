import type { MarqueeWallProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const marqueeWallPresets = {
  "photo-wall": {},
  rooftops: { columns: 4, tilt: 46, turn: 0, roll: -32, gap: 22, radius: 18, edgeFade: 0.8 },
  "night-flight": { mode: "fly", tilt: 4, turn: -8, gap: 28, columns: 4, edgeFade: 0.4 },
  "old-prints": {
    columns: 7,
    greyscale: true,
    tilt: 8,
    turn: 22,
    gap: 8,
    radius: 2,
    speed: "slow",
    variance: 0.8,
    dim: 0.5,
  },
  "shop-window": {
    columns: 3,
    tilt: 0,
    turn: 0,
    followPointer: true,
    gap: 26,
    radius: 26,
    variance: 0.2,
    lift: 112,
  },
} as const satisfies Record<NonNullable<MarqueeWallProps["preset"]>, Partial<MarqueeWallProps>>;
