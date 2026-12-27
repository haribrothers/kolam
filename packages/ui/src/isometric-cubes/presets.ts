import type { IsometricCubesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const isometricCubesPresets = {
  stepwell: {},
  "terracotta-yard": {
    color: "accent",
    color2: "chart-4",
    mix: 0.3,
    size: 88,
    followPointer: true,
  },
  "paddy-terraces": {
    style: "tiles",
    color: "chart-2",
    color2: "chart-4",
    mix: 0.35,
    size: 120,
    followPointer: true,
  },
  "gopuram-stones": {
    color: "chart-4",
    color2: "chart-5",
    mix: 0.4,
    size: 152,
    rise: 0.8,
    speed: 0.7,
  },
} as const satisfies Record<
  NonNullable<IsometricCubesProps["preset"]>,
  Partial<IsometricCubesProps>
>;
