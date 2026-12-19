import type { PerspectiveGridProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const perspectiveGridPresets = {
  "temple-courtyard": {},
  "salt-pans": {
    color: "chart-3",
    glowColor: "chart-2",
    scan: true,
    size: 60,
    horizon: 35,
  },
  "long-corridor": {
    sides: "both",
    color: "chart-5",
    glowColor: "chart-4",
    glow: 0.8,
    size: 110,
  },
  "evening-ghat": {
    color: "chart-4",
    glowColor: "chart-5",
    glow: 1,
    horizon: 55,
    size: 120,
    lineWidth: 2,
    speed: 0.6,
  },
} as const satisfies Record<
  NonNullable<PerspectiveGridProps["preset"]>,
  Partial<PerspectiveGridProps>
>;
