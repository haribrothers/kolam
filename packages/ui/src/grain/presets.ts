import type { GrainProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const grainPresets = {
  film: {},
  sandstone: { opacity: 14, size: 2, color: "chart-4" },
  "chalk-board": { opacity: 10, size: 1.5, color: "muted-foreground" },
} as const satisfies Record<NonNullable<GrainProps["preset"]>, Partial<GrainProps>>;
