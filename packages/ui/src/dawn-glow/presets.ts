import type { DawnGlowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const dawnGlowPresets = {
  "first-light": {},
  "misty-morning": { intensity: "soft", speed: 0.6 },
  "evening-tide": { origin: "bottom", angle: 80 },
} as const satisfies Record<NonNullable<DawnGlowProps["preset"]>, Partial<DawnGlowProps>>;
