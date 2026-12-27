import type { PulliFieldProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliFieldPresets = {
  courtyard: {},
  festival: { shape: "shapes", columns: 21, rows: 13, dotSize: 8, crest: "chart-3" },
  rainfall: {
    shape: "line",
    columns: 25,
    rows: 11,
    dotColor: "border",
    crest: "chart-2",
    effect: "stipple",
    waveSpeed: "slow",
  },
  "chalk-dust": {
    shape: "square",
    columns: 31,
    rows: 19,
    dotSize: 3,
    dotColor: "muted-foreground",
    effect: "stipple",
  },
  "crystal-bead": { lens: "magnify", dotSize: 3, clickRipple: true },
  "lotus-seeds": {
    lens: "magnify",
    arrangement: "spiral",
    dotSize: 4,
    dotGap: 15,
    color1: "chart-5",
    color2: "chart-4",
    glowColor: "chart-5",
    colorAngle: 90,
    twist: 35,
    clickRipple: true,
  },
  "honeycomb-glass": {
    lens: "magnify",
    arrangement: "hexagon",
    dotSize: 6,
    dotGap: 20,
    lensSize: 300,
    color1: "chart-4",
    color2: "accent",
    glowColor: "chart-4",
    restOpacity: 0.45,
    clickRipple: true,
  },
  "rice-flour": {
    lens: "magnify",
    arrangement: "scatter",
    dotSize: 3,
    dotGap: 10,
    lensSize: 200,
    color1: "foreground",
    color2: "chart-3",
    glowColor: "chart-3",
    glow: 0.4,
    restOpacity: 0.5,
    sparkle: true,
    clickRipple: true,
  },
  stepwell: {
    lens: "pinch",
    dotSize: 3,
    color1: "chart-2",
    color2: "chart-3",
    glowColor: "chart-2",
    clickRipple: true,
  },
  "temple-whirl": {
    lens: "pinch",
    arrangement: "spiral",
    dotSize: 3,
    dotGap: 14,
    lensSize: 330,
    lensStrength: 0.8,
    twist: 160,
    waveHeight: 8,
    color1: "chart-5",
    color2: "chart-2",
    glowColor: "chart-5",
    glow: 0.5,
    clickRipple: true,
  },
} as const satisfies Record<NonNullable<PulliFieldProps["preset"]>, Partial<PulliFieldProps>>;

/** The preset made for each lens, which the lens takes when no preset is named. */
export const pulliFieldHomes = {
  none: "courtyard",
  magnify: "crystal-bead",
  pinch: "stepwell",
} as const satisfies Record<
  NonNullable<PulliFieldProps["lens"]>,
  NonNullable<PulliFieldProps["preset"]>
>;
