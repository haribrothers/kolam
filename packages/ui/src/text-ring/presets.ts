import type { TextRingProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const textRingPresets = {
  seal: {},
  "counter-seal": { direction: "anticlockwise" },
  "slow-wheel": { speed: "slow" },
} as const satisfies Record<NonNullable<TextRingProps["preset"]>, Partial<TextRingProps>>;
