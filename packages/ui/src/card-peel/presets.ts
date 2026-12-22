import type { CardPeelProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const cardPeelPresets = {
  "page-corner": {},
  "wide-turn": { size: 128, curl: 200 },
  "fruit-label": { shape: "sticker" },
  "fridge-door": { shape: "sticker", grab: true },
  "temple-foil": { shape: "sticker", grab: true, finish: "foil" },
} as const satisfies Record<NonNullable<CardPeelProps["preset"]>, Partial<CardPeelProps>>;

/** The preset made for each shape, which the playground starts from. */
export const cardPeelHomes = {
  corner: "page-corner",
  sticker: "fruit-label",
} as const satisfies Record<
  NonNullable<CardPeelProps["shape"]>,
  NonNullable<CardPeelProps["preset"]>
>;
