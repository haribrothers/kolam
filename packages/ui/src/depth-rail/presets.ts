import type { DepthRailProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const depthRailPresets = {
  "long-verandah": {},
  "temple-steps": {
    cardWidth: 232,
    aspect: "landscape",
    depth: 5,
    spacing: 130,
    spread: 0,
    turn: 0,
    rise: 58,
    falloff: 0.14,
    blur: 0,
    radius: 10,
  },
  "monsoon-haze": {
    aspect: "portrait",
    cardWidth: 176,
    depth: 5,
    spacing: 260,
    spread: 130,
    turn: 12,
    falloff: 0.34,
    blur: 14,
    radius: 24,
  },
  "side-street": {
    cardWidth: 200,
    depth: 6,
    spacing: 170,
    spread: 35,
    turn: 40,
    turnSide: "start",
    falloff: 0.12,
    blur: 3,
    radius: 4,
  },
  "lamp-lit": {
    aspect: "landscape",
    cardWidth: 232,
    depth: 3,
    spacing: 300,
    spread: 120,
    turn: 30,
    falloff: 0.36,
    tint: "accent",
    blur: 4,
    autoplay: true,
    interval: 2.4,
  },
} as const satisfies Record<NonNullable<DepthRailProps["preset"]>, Partial<DepthRailProps>>;
