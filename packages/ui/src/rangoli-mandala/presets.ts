import type { RangoliMandalaProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const rangoliMandalaPresets = {
  "onam-flowers": {},
  "marigold-ring": {
    shape: "round",
    petals: 16,
    rings: 5,
    color: "chart-4",
    color2: "accent",
    color3: "chart-4",
  },
  "mango-leaves": {
    shape: "leaf",
    petals: 18,
    color: "chart-2",
    color2: "chart-4",
    color3: "chart-2",
  },
  "chalk-circle": {
    finish: "lines",
    rings: 6,
    petals: 12,
    color: "foreground",
    color2: "accent",
    color3: "foreground",
    strength: 0.7,
    size: 1.5,
  },
  "peacock-court": {
    rings: 6,
    petals: 10,
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-5",
    size: 1.6,
    speed: 0.6,
  },
} as const satisfies Record<
  NonNullable<RangoliMandalaProps["preset"]>,
  Partial<RangoliMandalaProps>
>;
