import type { ImageRippleProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const imageRipplePresets = {
  "temple-tank": {},
  "tiled-pool": {
    style: "grid",
    strength: 1.2,
    size: 200,
  },
  "monsoon-glass": {
    style: "turbulence",
    strength: 1.2,
    size: 220,
  },
  signboard: {
    target: "text",
    text: "Vanakkam",
    strength: 0.8,
    size: 180,
  },
} as const satisfies Record<NonNullable<ImageRippleProps["preset"]>, Partial<ImageRippleProps>>;
