import type { GlowCardProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const glowCardPresets = {
  lamp: {},
  ember: { glowSize: 40, intensity: 0.35, glow: "chart-4" },
  moonrise: { glowSize: 90, intensity: 0.1, glow: "foreground" },
} as const satisfies Record<NonNullable<GlowCardProps["preset"]>, Partial<GlowCardProps>>;
