import type { DiyaLightsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const diyaLightsPresets = {
  karthigai: {},
  "festival-night": {
    layout: "scatter",
    count: 16,
    size: 56,
    glow: 0.8,
    lampColor: "accent",
  },
  "one-wish": {
    count: 1,
    size: 150,
    glow: 1,
    speed: 0.7,
  },
  "temple-steps": {
    count: 13,
    size: 46,
    glow: 0.45,
    color: "chart-4",
    color2: "chart-5",
    lampColor: "chart-4",
    sway: 0.8,
  },
} as const satisfies Record<NonNullable<DiyaLightsProps["preset"]>, Partial<DiyaLightsProps>>;
