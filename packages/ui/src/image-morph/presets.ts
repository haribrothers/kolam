import type { ImageMorphProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const imageMorphPresets = {
  "wet-paint": {},
  "heat-haze": {
    transition: "melt",
    strength: 1.8,
    scale: 0.8,
    fringe: 0.6,
    duration: 1.6,
    idleDrift: 0.4,
  },
  "shore-wave": {
    transition: "wipe",
  },
  "monsoon-curtain": {
    transition: "wipe",
    strength: 1.8,
    scale: 3,
    fringe: 0.5,
    duration: 1.5,
  },
  "glass-sheet": {
    transition: "bend",
  },
  aquarium: {
    transition: "bend",
    strength: 1.6,
    shine: 1,
    fringe: 0.6,
    titleSize: 1.3,
    imageSize: 0.75,
    titleColor: "accent",
  },
  "temple-bell": {
    transition: "ripple",
  },
  stepwell: {
    transition: "ripple",
    scale: 3,
    strength: 1.6,
    duration: 1.6,
    fringe: 0.55,
  },
  "conch-shell": {
    transition: "whirl",
  },
  whirlpool: {
    transition: "whirl",
    strength: 1.8,
    scale: 2.5,
    duration: 1.6,
    fringe: 0.5,
  },
} as const satisfies Record<NonNullable<ImageMorphProps["preset"]>, Partial<ImageMorphProps>>;

/** The preset made for each transition, which it takes when no preset is named. */
export const imageMorphHomes = {
  melt: "wet-paint",
  wipe: "shore-wave",
  bend: "glass-sheet",
  ripple: "temple-bell",
  whirl: "conch-shell",
} as const satisfies Record<
  NonNullable<ImageMorphProps["transition"]>,
  NonNullable<ImageMorphProps["preset"]>
>;
