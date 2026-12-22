import type { FocusGridProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const focusGridPresets = {
  "quiet-company": {},
  "gallery-hush": { dim: 0.25 },
  "old-prints": { dimStyle: "greyscale" },
  "torch-walk": { dimStyle: "greyscale", reveal: "pointer" },
} as const satisfies Record<NonNullable<FocusGridProps["preset"]>, Partial<FocusGridProps>>;
