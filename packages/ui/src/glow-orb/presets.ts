import type { GlowOrbProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const glowOrbPresets = {
  "oil-lamp": {},
  "glass-bangle": {
    style: "glass",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
  },
  "bronze-bell": {
    style: "rings",
    color: "chart-4",
    color2: "accent",
    color3: "chart-5",
  },
  "full-moon": {
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-5",
    size: 0.85,
    speed: 0.7,
  },
  "sea-glass": {
    style: "glass",
    color: "chart-2",
    color2: "chart-4",
    color3: "chart-2",
    size: 0.6,
    speed: 0.8,
  },
} as const satisfies Record<NonNullable<GlowOrbProps["preset"]>, Partial<GlowOrbProps>>;
