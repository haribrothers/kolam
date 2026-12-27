import type { ImageRippleProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const imageRipplePresets = {
  "temple-tank": {},
  "indigo-vat": {
    style: "ripple",
    brushSize: 70,
    swirl: 0.9,
    rings: 3,
    spread: 3.2,
    trailGap: 40,
    tint: "chart-3",
    tintAmount: 0.5,
    glint: 0.8,
    glintColor: "foreground",
    fringe: 0.5,
    recovery: 0.8,
  },
  "tiled-pool": {
    style: "grid",
  },
  "palace-floor": {
    style: "grid",
    cells: 8,
    mode: "push",
    strength: 1.3,
    recovery: 0.7,
    fringe: 0.6,
    pointerSize: 1.4,
  },
  "palm-leaf": {
    style: "turbulence",
  },
  "kite-paper": {
    style: "turbulence",
    fray: 0.7,
    patternSize: 160,
    detail: 0.9,
    sensitivity: 1.5,
    reach: "page",
    travel: 1.2,
    tilt: 1.2,
    radius: 0,
    flow: 0.8,
    seed: 41,
  },
  signboard: {
    target: "text",
    text: "Vanakkam",
    strength: 1.4,
    bendSize: 180,
    fringe: 0.4,
    warp: 0.2,
  },
  "cinema-hoarding": {
    target: "text",
    text: "Monsoon",
    lens: "swirl",
    bendSize: 220,
    fringe: 0.7,
    edgeLight: 0.9,
    color: "accent",
    warp: 0.6,
    warpSize: 90,
    speed: 1.5,
  },
} as const satisfies Record<NonNullable<ImageRippleProps["preset"]>, Partial<ImageRippleProps>>;

/** The preset made for each style and for words, which they take when no preset is named. */
export const imageRippleHomes = {
  ripple: "temple-tank",
  grid: "tiled-pool",
  turbulence: "palm-leaf",
  text: "signboard",
} as const satisfies Record<string, NonNullable<ImageRippleProps["preset"]>>;
