import type { LightCorridorProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const lightCorridorPresets = {
  "pillared-hall": {},
  conch: {
    style: "spiral",
    color: "chart-4",
    color2: "accent",
    color3: "chart-5",
  },
  "temple-well": {
    style: "fall",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-2",
    density: 1.2,
  },
  "night-highway": {
    style: "road",
    color: "accent",
    color2: "chart-4",
    color3: "chart-5",
  },
  "indigo-gallery": {
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-5",
    density: 1.8,
    thickness: 0.6,
    glow: 0.7,
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<LightCorridorProps["preset"]>, Partial<LightCorridorProps>>;
