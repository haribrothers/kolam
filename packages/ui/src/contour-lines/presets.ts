import type { ContourLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const contourLinesPresets = {
  "nilgiri-map": {},
  "tea-slopes": {
    color: "chart-2",
    color2: "chart-4",
    lines: 34,
    scale: 520,
  },
  "deccan-dusk": {
    color: "chart-3",
    color2: "accent",
    lines: 18,
    lineWidth: 1.5,
    scale: 340,
  },
  "river-bed": {
    color: "chart-3",
    color2: "chart-2",
    lines: 48,
    scale: 700,
    lineWidth: 0.75,
  },
} as const satisfies Record<NonNullable<ContourLinesProps["preset"]>, Partial<ContourLinesProps>>;
