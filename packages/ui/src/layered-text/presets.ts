import type { LayeredTextProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const layeredTextPresets = {
  "carved-block": {},
  "paper-stack": { layers: 3, gap: 14 },
  "deep-relief": { layers: 10, gap: 6, color: "accent" },
} as const satisfies Record<NonNullable<LayeredTextProps["preset"]>, Partial<LayeredTextProps>>;
