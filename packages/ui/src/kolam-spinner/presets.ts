import type { KolamSpinnerProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamSpinnerPresets = {
  doorstep: {},
  "small-loop": { size: 24 },
  "ink-line": { size: 64, color: "foreground" },
} as const satisfies Record<NonNullable<KolamSpinnerProps["preset"]>, Partial<KolamSpinnerProps>>;
