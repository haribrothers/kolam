import type { BlockPrintProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const blockPrintPresets = {
  kalamkari: {},
  "garden-buta": {
    motif: "buta",
    color: "chart-2",
    color2: "chart-5",
    size: 64,
    gap: 0.5,
  },
  "temple-lotus": {
    motif: "lotus",
    color: "chart-5",
    color2: "chart-4",
    size: 108,
    gap: 0.15,
  },
  "indigo-vat": {
    color: "chart-3",
    color2: "chart-3",
    size: 120,
    wear: 0.85,
    gap: 0.2,
  },
} as const satisfies Record<NonNullable<BlockPrintProps["preset"]>, Partial<BlockPrintProps>>;
