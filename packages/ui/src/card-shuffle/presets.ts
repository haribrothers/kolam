import type { CardShuffleProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const cardShufflePresets = {
  "slow-hands": {},
  "flower-stall": { spring: "bouncy", interval: 3000 },
  "stage-wings": { stepX: 44, stepY: 18, lean: 8 },
  "stacked-ledger": { stepX: 0, stepY: 22, lean: 0 },
} as const satisfies Record<NonNullable<CardShuffleProps["preset"]>, Partial<CardShuffleProps>>;
