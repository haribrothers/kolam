import type { ScanSweepProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scanSweepPresets = {
  lighthouse: {},
  "shore-watch": {
    style: "beam",
    color: "chart-2",
    pointColor: "accent",
    trail: 0.3,
    rings: 5,
  },
  "sonar-blue": {
    color: "chart-3",
    pointColor: "chart-2",
    rings: 6,
    trail: 0.6,
    size: 1.4,
  },
  "bell-tower": {
    color: "chart-5",
    pointColor: "chart-4",
    rings: 3,
    trail: 0.15,
    size: 1,
    pointSize: 5,
  },
} as const satisfies Record<NonNullable<ScanSweepProps["preset"]>, Partial<ScanSweepProps>>;
