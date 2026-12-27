import type { SpectrumProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const spectrumPresets = {
  "gopuram-light": {},
  "dusk-gopuram": {
    turn: "tumble",
    color: "chart-3",
    color2: "chart-5",
    color3: "chart-3",
    color4: "chart-2",
    color5: "chart-2",
    bands: 2.2,
    scale: 1.35,
    baseWidth: 0.8,
  },
  "festival-burst": {
    style: "burst",
    color: "chart-5",
    color2: "accent",
    color3: "chart-4",
    color4: "transparent",
    color5: "transparent",
    grain: 0.5,
    twist: 0,
  },
  "peacock-fan": {
    style: "burst",
    color: "chart-2",
    color2: "chart-3",
    color3: "transparent",
    color4: "transparent",
    color5: "transparent",
    turn: "around",
    rays: 26,
    twist: 0.5,
    bend: 0.4,
    core: 0.8,
    grain: 0.25,
  },
  "sheesh-mahal": {
    style: "mosaic",
    saturation: 0.05,
    swirl: 0.8,
    bands: 1.5,
    softness: 0.3,
    glow: 0.15,
  },
  "thikri-wall": {
    style: "mosaic",
    tileSize: 1.8,
    rotation: 45,
    saturation: 2,
    range: "warm",
    bands: 2,
    scatter: 0.8,
    roundness: 0.5,
    glow: 0.15,
  },
  "mica-drift": {
    style: "shards",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    color4: "transparent",
    color5: "transparent",
  },
  "coloured-bangles": {
    style: "shards",
    material: "chrome",
    color: "accent",
    color2: "chart-4",
    color3: "chart-5",
    color4: "transparent",
    color5: "transparent",
    placement: "right",
    count: 700,
    shardSize: 1.7,
    twist: 0.9,
    markers: "none",
  },
  "temple-crystal": {
    style: "refract",
    color: "chart-5",
    color2: "accent",
    color3: "chart-4",
    color4: "chart-2",
    color5: "chart-3",
  },
  "evening-prism": {
    style: "refract",
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-4",
    color4: "chart-5",
    color5: "accent",
    position: 0.3,
    spread: 1.8,
    softness: 1,
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<SpectrumProps["preset"]>, Partial<SpectrumProps>>;

/** The preset made for each style, which the style takes when no preset is named. */
export const spectrumHomes = {
  pyramid: "gopuram-light",
  burst: "festival-burst",
  mosaic: "sheesh-mahal",
  shards: "mica-drift",
  refract: "temple-crystal",
} as const satisfies Record<
  NonNullable<SpectrumProps["style"]>,
  NonNullable<SpectrumProps["preset"]>
>;
