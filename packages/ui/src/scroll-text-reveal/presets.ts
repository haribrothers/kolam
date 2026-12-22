import type { ScrollTextRevealProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scrollTextRevealPresets = {
  "lamp-light": {},
  "rising-tide": { effect: "rise", spread: 6 },
  "clearing-mist": { effect: "rise", blur: 4, spread: 8 },
} as const satisfies Record<
  NonNullable<ScrollTextRevealProps["preset"]>,
  Partial<ScrollTextRevealProps>
>;
