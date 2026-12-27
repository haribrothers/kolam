import type { AthangudiTilesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const athangudiTilesPresets = {
  "chettinad-hall": {},
  "temple-star": {
    pattern: "star",
    color: "chart-3",
    color2: "chart-4",
    color3: "chart-5",
    size: 120,
  },
  "verandah-border": {
    pattern: "border",
    color: "chart-5",
    color2: "chart-4",
    color3: "accent",
    size: 84,
  },
  "kitchen-floor": {
    size: 64,
    color: "chart-2",
    color2: "chart-4",
    color3: "chart-3",
    grout: 1,
    corner: "end",
  },
} as const satisfies Record<
  NonNullable<AthangudiTilesProps["preset"]>,
  Partial<AthangudiTilesProps>
>;
