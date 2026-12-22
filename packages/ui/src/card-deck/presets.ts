import type { CardDeckProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const cardDeckPresets = {
  "letter-pile": {},
  "neat-ledger": { mess: 0, step: 14 },
  "dealt-hand": { layout: "fan" },
  "peacock-tail": { layout: "fan", spread: 60 },
} as const satisfies Record<NonNullable<CardDeckProps["preset"]>, Partial<CardDeckProps>>;
