import type { ScrollProgressProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scrollProgressPresets = {
  "reading-line": {},
  "pulli-path": { thickness: 4, marks: 9, ends: "round", track: true },
  "temple-cord": { position: "bottom", thickness: 10, color: "chart-2", track: true },
  "thin-ink": { thickness: 1, color: "foreground", track: true },
} as const satisfies Record<
  NonNullable<ScrollProgressProps["preset"]>,
  Partial<ScrollProgressProps>
>;
