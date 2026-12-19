import type { ImageMorphProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const imageMorphPresets = {
  "wet-paint": {},
  "shore-wave": {
    transition: "wipe",
    strength: 1.2,
    scale: 1.2,
  },
  "fine-powder": {
    strength: 0.5,
    scale: 4,
  },
  "heat-haze": {
    strength: 2,
    scale: 0.7,
  },
} as const satisfies Record<NonNullable<ImageMorphProps["preset"]>, Partial<ImageMorphProps>>;
