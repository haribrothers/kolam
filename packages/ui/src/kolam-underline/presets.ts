import type { KolamUnderlineProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamUnderlinePresets = {
  doorstep: {},
  threshold: { variant: "circle" },
  "fine-thread": { thickness: 1, dots: false },
  "bold-rope": { thickness: 3.5, color: "chart-2" },
} as const satisfies Record<
  NonNullable<KolamUnderlineProps["preset"]>,
  Partial<KolamUnderlineProps>
>;
