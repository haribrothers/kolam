import type { ScanSweepProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scanSweepPresets = {
  lighthouse: {},
  "harbour-floor": {
    tilt: 58,
    scale: 1.3,
    color2: "chart-2",
    rings: 8,
    spokes: 24,
    contacts: 10,
    trail: 0.8,
  },
  "temple-gong": {
    mode: "pulse",
    color2: "chart-4",
    rings: 4,
    spokes: 0,
    scale: 1.1,
    clutter: 0.7,
    contacts: 9,
  },
  "night-tide": {
    style: "lines",
  },
  "loom-light": {
    style: "lines",
    direction: "horizontal",
    color2: "chart-4",
    density: 0.8,
    waveCount: 0.6,
    waveHeight: 1.3,
    lineWidth: 3,
    fringe: 0.1,
    screenLines: 0,
    trail: 1,
    glow: 0.7,
    scanSpeed: 0.7,
  },
  "monsoon-rain": {
    style: "lines",
    direction: "diagonal",
    color2: "chart-2",
    density: 0.8,
    waveCount: 2.4,
    waveHeight: 1.8,
    lineWidth: 1.5,
    scanGap: 0.6,
    pointerEffect: "pinch",
  },
} as const satisfies Record<NonNullable<ScanSweepProps["preset"]>, Partial<ScanSweepProps>>;

/** The preset made for each style, which the style takes when no preset is named. */
export const scanSweepHomes = {
  round: "lighthouse",
  lines: "night-tide",
} as const satisfies Record<
  NonNullable<ScanSweepProps["style"]>,
  NonNullable<ScanSweepProps["preset"]>
>;
