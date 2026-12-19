import type { PulliReliefProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliReliefPresets = {
  "draped-silk": {},
  "marina-swell": {
    surface: "sea",
    cell: 6,
    recede: 0.55,
    crest: 0.5,
    detail: 0.5,
    height: 1.1,
    contrast: 1.6,
    brightness: 0.1,
    color2: "chart-2",
    fade: "none",
  },
  "temple-pond": {
    surface: "pond",
    cell: 7,
    recede: 0.45,
    crest: 0.6,
    color1: "chart-2",
    color2: "chart-4",
    autoRing: 6,
    ringWidth: 0.5,
    ringStrength: 0.8,
  },
  "loom-lines": {
    mark: "line",
    cell: 7,
    markSize: 0.85,
    growth: 1,
    glow: 0.1,
    direction: 80,
    color1: "accent",
    color2: "chart-4",
    pointerEffect: "swell",
  },
  "meter-wall": {
    mark: "slat",
    surface: "flat",
    cell: 10,
    markHeight: 1.8,
    roundness: 1,
    color1: "chart-3",
    color2: "chart-5",
    fade: "none",
    pointerEffect: "light",
    lean: 0.5,
  },
  "monsoon-cloud": {
    mark: "square",
    surface: "cloud",
    cell: 6,
    markSize: 0.8,
    roundness: 0,
    growth: 0.3,
    shading: "dots",
    tones: 5,
    crest: 0.2,
    glow: 0.1,
    color2: "chart-3",
    fade: "none",
    drift: 0.6,
  },
  "mixed-marks": {
    mark: "shapes",
    cell: 18,
    markSize: 1,
    growth: 0.5,
    sizeVariety: 0.3,
    scale: 0.7,
    color1: "accent",
    color2: "chart-4",
    color3: "chart-5",
    color4: "chart-2",
    pointerEffect: "clear",
    fade: "none",
  },
} as const satisfies Record<NonNullable<PulliReliefProps["preset"]>, Partial<PulliReliefProps>>;

/** The preset made for each surface, which the surface takes when no preset is named. */
export const pulliReliefHomes = {
  cloth: "draped-silk",
  sea: "marina-swell",
  pond: "temple-pond",
  cloud: "monsoon-cloud",
  flat: "meter-wall",
} as const satisfies Record<
  NonNullable<PulliReliefProps["surface"]>,
  NonNullable<PulliReliefProps["preset"]>
>;
