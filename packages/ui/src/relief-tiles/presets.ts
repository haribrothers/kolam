import type { ReliefTilesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const reliefTilesPresets = {
  athangudi: {},
  "river-pebbles": {
    shape: "round",
    cell: 52,
    gap: 6,
    softness: 0.8,
    bulge: 0.95,
    height: 0.55,
    waveSize: 0.7,
    light1: "chart-3",
    light2: "chart-1",
  },
  "marble-court": {
    lighting: "behind",
    cell: 96,
    gap: 2,
    roundness: 0.1,
    softness: 0.25,
    bulge: 0.2,
    gloss: 1,
    height: 0.4,
    waveSize: 1.6,
    angle: 45,
    light1: "chart-4",
    light2: "accent",
  },
  "noon-courtyard": {
    lighting: "above",
    cell: 72,
    roundness: 0.6,
    bulge: 0.7,
    gloss: 0.5,
    tilt: 0.75,
    light1: "chart-5",
    light2: "chart-4",
    pulse: 1.4,
    pulseFrom: "random",
  },
  "night-market": {
    cell: 48,
    gap: 3,
    angle: 20,
    height: 0.65,
    waveSize: 1.4,
    tilt: 0.4,
    depth: 0.9,
    glow: 0.6,
    speed: 1.4,
    light1: "chart-5",
    light2: "chart-2",
  },
} as const satisfies Record<NonNullable<ReliefTilesProps["preset"]>, Partial<ReliefTilesProps>>;
