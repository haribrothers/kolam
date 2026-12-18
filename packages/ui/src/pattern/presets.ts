import type { PatternProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const patternPresets = {
  "temple-floor": {},
  "graph-paper": { kind: "grid", size: 32, fade: "edges", color: "border" },
  honeycomb: { kind: "hexagon", size: 40, fade: "edges" },
  threshold: { kind: "kolam", size: 48, fade: "edges", color: "muted-foreground" },
} as const satisfies Record<NonNullable<PatternProps["preset"]>, Partial<PatternProps>>;
