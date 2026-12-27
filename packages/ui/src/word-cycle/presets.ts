import type { WordCycleProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const wordCyclePresets = {
  turnstile: {},
  "bead-curtain": { by: "letter", interval: 3 },
  "steady-lane": { stableWidth: true, interval: 2 },
} as const satisfies Record<NonNullable<WordCycleProps["preset"]>, Partial<WordCycleProps>>;
