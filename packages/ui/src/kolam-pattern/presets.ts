import type { KolamPatternProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamPatternPresets = {
  "lotus-pond": {},
  "morning-sikku": { name: "sikku", animate: true },
  "low-tide": { name: "wave", lineColor: "chart-2" },
  "half-drawn": { unfinished: true },
} as const satisfies Record<NonNullable<KolamPatternProps["preset"]>, Partial<KolamPatternProps>>;
