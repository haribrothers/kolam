import type { HelixGalleryProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const helixGalleryPresets = {
  "slow-climb": {},
  "ribbon-stair": {
    perTurn: 14,
    radius: 250,
    rise: 32,
    cardWidth: 112,
    aspect: "portrait",
    cardRadius: 0,
    facing: "outward",
    speed: 0.8,
    frontScale: 1,
    depthFade: 0.6,
    edgeBlur: 2,
  },
  "thoranam-twist": {
    direction: "down",
    perTurn: 6,
    radius: 200,
    rise: 84,
    turns: 1.5,
    cardWidth: 116,
    aspect: "square",
    cardRadius: 32,
    cardTurn: 16,
    frontScale: 1.35,
    line: true,
  },
  "wide-well": {
    move: "all",
    turns: 1.5,
    perTurn: 7,
    radius: 330,
    rise: 84,
    cardWidth: 236,
    aspect: "landscape",
    cardRadius: 6,
    speed: 0.3,
    frontScale: 1.3,
    depthFade: 0.65,
    edgeBlur: 8,
    mono: true,
  },
} as const satisfies Record<NonNullable<HelixGalleryProps["preset"]>, Partial<HelixGalleryProps>>;
