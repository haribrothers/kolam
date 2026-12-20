import type { RippleLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const rippleLinesPresets = {
  backwaters: {},
  "thread-curtain": {
    color: "foreground",
    color2: "chart-4",
    color3: "accent",
    lines: 120,
    angle: 90,
    waveHeight: 0.8,
    twist: 0.6,
    bounce: 0.7,
    returnTime: 2.2,
    highlight: 0,
    glow: 0.35,
  },
  "monsoon-wind": {
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-3",
    lines: 48,
    lineWidth: 1.5,
    angle: -60,
    waveHeight: 1.7,
    waveSize: 0.75,
    twist: 1.6,
    highlightWidth: 1.5,
    scan: true,
    speed: 1.4,
    seed: 23,
  },
  "veena-strings": {
    mode: "float",
    color: "accent",
    color2: "chart-5",
    color3: "chart-4",
    angle: 0,
    glow: 0.5,
  },
  "kite-tails": {
    mode: "float",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    angle: 35,
    bands: 2,
    linesEach: 16,
    lineGap: 9,
    twist: 1.7,
    tilt: 25,
    spread: 1.2,
    depthBlur: 0.2,
    glow: 0.35,
    colorSpeed: 0.6,
    seed: 41,
  },
} as const satisfies Record<NonNullable<RippleLinesProps["preset"]>, Partial<RippleLinesProps>>;

/** The preset made for each mode, which the mode takes when no preset is named. */
export const rippleLinesHomes = {
  swell: "backwaters",
  float: "veena-strings",
} as const satisfies Record<
  NonNullable<RippleLinesProps["mode"]>,
  NonNullable<RippleLinesProps["preset"]>
>;
