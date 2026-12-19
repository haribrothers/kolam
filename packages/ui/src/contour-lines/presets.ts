import type { ContourLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const contourLinesPresets = {
  "nilgiri-dawn": {},
  "tea-slopes": {
    color: "chart-2",
    color2: "chart-4",
    lines: 44,
    scale: 0.7,
    elevation: 0.65,
    tilt: 46,
    lineWidth: 0.75,
    heading: "left",
    haze: 0.2,
  },
  "deccan-dusk": {
    color: "chart-5",
    color2: "chart-4",
    lines: 13,
    lineWidth: 2,
    strongLines: false,
    scale: 1.15,
    detail: 0.2,
    elevation: 1.2,
    tilt: 22,
    glow: 0.9,
    haze: 0.6,
  },
  "ladakh-night": {
    color: "chart-3",
    color2: "foreground",
    lines: 34,
    lineWidth: 0.75,
    detail: 0.7,
    elevation: 1.45,
    tilt: 36,
    scale: 1.2,
    markers: "plus",
    glow: 0.35,
    haze: 0.5,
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
    color2: "chart-2",
    lines: 52,
    lineWidth: 0.75,
    scale: 1.15,
    detail: 0.2,
    strongLines: false,
    speed: 0.5,
    glow: 0.8,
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
