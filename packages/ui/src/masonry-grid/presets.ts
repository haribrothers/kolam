import type { MasonryGridProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const masonryGridPresets = {
  "print-room": {},
  "shutter-fall": { enterFrom: "above", hover: "lift", captions: "always", gap: 20, radius: 18 },
  "market-day": { enterFrom: "random", hover: "dim-others", columns: 5, gap: 4, radius: 2 },
  "courtyard-bloom": { enterFrom: "centre", hover: "lift", gap: 28, radius: 32, captions: "none" },
  "side-streets": { enterFrom: "sides", columns: 2, gap: 16, radius: 0, captions: "always" },
} as const satisfies Record<NonNullable<MasonryGridProps["preset"]>, Partial<MasonryGridProps>>;
