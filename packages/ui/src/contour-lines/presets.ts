import type { ContourLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const contourLinesPresets = {
  "nilgiri-dawn": {},
  "tea-slopes": {
    color: "chart-2",
    lines: 46,
    lineWidth: 0.75,
    strongLines: false,
    scale: 1.9,
    detail: 0,
    elevation: 1.25,
    tilt: 52,
    heading: "left",
    haze: 0.1,
    glow: 0.8,
    brightness: 1.3,
  },
  "deccan-dusk": {
    color: "chart-5",
    color2: "chart-4",
    lines: 14,
    lineWidth: 2,
    strongLines: false,
    scale: 1.2,
    detail: 0,
    elevation: 1.5,
    tilt: 15,
    glow: 0.9,
    haze: 0.6,
    seed: 12,
  },
  "ladakh-night": {
    color: "chart-3",
    color2: "chart-2",
    lines: 30,
    lineWidth: 0.75,
    scale: 0.7,
    detail: 0.4,
    elevation: 1.35,
    tilt: 40,
    seed: 27,
    markers: "plus",
    glow: 0.5,
    speed: 0.6,
  },
  "nilgiri-map": {
    view: "map",
    color: "chart-2",
    color2: "chart-4",
    lines: 28,
    speed: 0.4,
    glow: 0.5,
  },
  "river-bed": {
    view: "map",
    color: "chart-3",
    color2: "transparent",
    lines: 40,
    lineWidth: 0.75,
    scale: 1.5,
    detail: 0,
    strongLines: false,
    speed: 0.5,
    glow: 0.9,
    seed: 33,
    pointerEffect: "trace",
  },
} as const satisfies Record<NonNullable<ContourLinesProps["preset"]>, Partial<ContourLinesProps>>;

/** The preset made for each view, which the view takes when no preset is named. */
export const contourLinesHomes = {
  landscape: "nilgiri-dawn",
  map: "nilgiri-map",
} as const satisfies Record<
  NonNullable<ContourLinesProps["view"]>,
  NonNullable<ContourLinesProps["preset"]>
>;
