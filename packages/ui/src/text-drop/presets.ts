import type { TextDropProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const textDropPresets = {
  "ripe-mangoes": {},
  "rubber-balls": { bounce: 0.65, trigger: "click" },
  "paper-weights": { bounce: 0.1 },
  "loose-type": { grab: true, bounce: 0.5 },
} as const satisfies Record<NonNullable<TextDropProps["preset"]>, Partial<TextDropProps>>;
