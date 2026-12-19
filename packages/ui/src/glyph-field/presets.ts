import type { GlyphFieldProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const glyphFieldPresets = {
  "night-letters": {},
  "kolam-spelled": {
    text: "kolam",
    size: 12,
  },
  "railway-board": {
    style: "terminal",
    effect: "glitch",
    color2: "chart-4",
    size: 16,
  },
  "palm-leaf": {
    style: "gradient",
    color2: "chart-4",
    color3: "chart-5",
    size: 13,
  },
  "bazaar-neon": {
    style: "neon",
    color2: "accent",
    color3: "chart-3",
    size: 15,
    strength: 1,
  },
} as const satisfies Record<NonNullable<GlyphFieldProps["preset"]>, Partial<GlyphFieldProps>>;
