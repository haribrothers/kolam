import type { ColourWashProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const colourWashPresets = {
  "midnight-silk": {},
  "holi-morning": {
    type: "radial",
    angle: -140,
    color1: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    color4: "chart-4",
    fold: 0.75,
    scale: 0.75,
    satin: 0.35,
    softness: 0.4,
    grain: 0.15,
    seed: 72,
  },
  "rangoli-pools": {
    style: "pools",
    color1: "chart-5",
    color2: "chart-3",
    color3: "accent",
    color4: "chart-2",
    color5: "chart-4",
    grain: 0.15,
  },
  "lotus-pond": {
    style: "pools",
    color1: "chart-2",
    color2: "chart-3",
    color3: "transparent",
    color4: "transparent",
    color5: "transparent",
    count: 4,
    size: 1.25,
    motion: "orbit",
    grain: 0.6,
    seed: 17,
  },
  "lamp-oil": {
    style: "pools",
    blend: "gooey",
    color1: "accent",
    color2: "chart-4",
    color3: "transparent",
    color4: "transparent",
    color5: "transparent",
    pointerColor: "chart-4",
    count: 7,
    reach: 0.75,
    grain: 0,
  },
  "ink-drops": {
    style: "pools",
    blend: "gooey",
    color1: "chart-3",
    color2: "transparent",
    color3: "transparent",
    color4: "transparent",
    color5: "transparent",
    pointerColor: "chart-5",
    count: 6,
    reach: 0.8,
    size: 0.9,
    motion: "rise",
    outline: "rings",
    grain: 0,
    seed: 23,
  },
  "silk-blinds": {
    style: "blinds",
    angle: 25,
    color1: "chart-5",
    color2: "accent",
    color3: "chart-4",
    color4: "transparent",
  },
  "temple-steps": {
    style: "blinds",
    angle: 0,
    color1: "chart-3",
    color2: "chart-2",
    color3: "transparent",
    color4: "transparent",
    slats: 26,
    lightSize: 1.2,
    lightSoftness: 1,
    relief: 0.9,
    mirror: true,
    bend: 0,
    shine: 0.25,
    sway: 0.6,
  },
} as const satisfies Record<NonNullable<ColourWashProps["preset"]>, Partial<ColourWashProps>>;

/** The preset made for each style, which the style takes when no preset is named. */
export const colourWashHomes = {
  flow: "midnight-silk",
  pools: "rangoli-pools",
  blinds: "silk-blinds",
} as const satisfies Record<
  NonNullable<ColourWashProps["style"]>,
  NonNullable<ColourWashProps["preset"]>
>;
