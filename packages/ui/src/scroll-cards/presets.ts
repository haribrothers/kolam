import type { ScrollCardsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scrollCardsPresets = {
  "palm-cards": {},
  "slate-pile": { offset: 28, scale: 0.92, dim: 0.35, distance: 120, radius: 32 },
  "letter-tray": { offset: 6, scale: 0.99, tilt: 4, dim: 0.06, radius: 6 },
  "tea-tins": { offset: 22, scale: 0.88, blur: 5, dim: 0.1, top: 6 },
} as const satisfies Record<NonNullable<ScrollCardsProps["preset"]>, Partial<ScrollCardsProps>>;
