import type { KolamBorderProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamBorderPresets = {
  doorstep: {},
  "lotus-pond": {
    pattern: "lotus",
    side: "both",
    color: "chart-5",
    dotColor: "chart-4",
    depth: 64,
  },
  "temple-sari": {
    pattern: "temple",
    color: "chart-4",
    dotColor: "chart-5",
    depth: 72,
    lineWidth: 2.5,
  },
  "indigo-hem": {
    side: "both",
    color: "chart-3",
    dotColor: "chart-2",
    depth: 36,
    lineWidth: 1.5,
  },
} as const satisfies Record<NonNullable<KolamBorderProps["preset"]>, Partial<KolamBorderProps>>;
