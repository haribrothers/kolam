import type { FluidProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const fluidPresets = {
  "lotus-pond": {},
  "lamp-oil": {
    look: "molten",
    color1: "accent",
    color2: "chart-5",
    color3: "chart-4",
    glow: 0.6,
    swirl: 0.5,
    drift: "up",
  },
  "silver-vessel": {
    look: "chrome",
    detail: 4,
    color1: "foreground",
    color2: "foreground",
    color3: "foreground",
  },
  lodestone: {
    look: "ferro",
    color1: "foreground",
    color2: "chart-3",
    color3: "accent",
  },
  "summer-road": {
    look: "heat",
    tilt: 0,
    color1: "chart-3",
    color2: "chart-5",
    color3: "accent",
    grain: 0.5,
  },
  "temple-tank": {
    look: "rangoli",
    color1: "accent",
    color2: "chart-4",
    color3: "chart-2",
    colorUse: "order",
    glow: 0.3,
    shading: 0.5,
    grain: 0.5,
    thickness: 0.3,
    persistence: 0.95,
    swirl: 0.35,
    driftSpeed: 0.15,
    autoStrength: 0.15,
    start: "rangoli",
  },
  holi: {
    color1: "chart-5",
    color2: "chart-4",
    color3: "chart-2",
    colorUse: "order",
    glow: 0.45,
    shading: 0.6,
    grain: 0.35,
    thickness: 0.1,
    persistence: 0.8,
    swirl: 0.6,
    drift: "none",
    autoStrength: 0.8,
    force: 1.3,
    pointerSize: 1.2,
    momentum: 0.65,
    splashSize: 1.4,
    addPowder: true,
    start: "bloom",
  },
} as const satisfies Record<NonNullable<FluidProps["preset"]>, Partial<FluidProps>>;

/** The preset made for each look, which the look takes when no preset is named. */
export const fluidHomes = {
  ether: "lotus-pond",
  molten: "lamp-oil",
  chrome: "silver-vessel",
  ferro: "lodestone",
  heat: "summer-road",
  rangoli: "temple-tank",
} as const satisfies Record<NonNullable<FluidProps["look"]>, NonNullable<FluidProps["preset"]>>;
