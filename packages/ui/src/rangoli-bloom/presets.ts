import type { RangoliBloomProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const rangoliBloomPresets = {
  festival: {},
  doorstep: { rings: 2, petals: 6, size: "sm", palette: "chalk", twist: 0 },
  "lotus-gate": { rings: 3, petals: 10, palette: "peacock", twist: 24 },
  "grand-welcome": { rings: 4, petals: 12, size: "lg", palette: "marigold" },
} as const satisfies Record<NonNullable<RangoliBloomProps["preset"]>, Partial<RangoliBloomProps>>;
