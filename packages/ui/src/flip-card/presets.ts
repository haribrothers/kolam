import type { FlipCardProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const flipCardPresets = {
  "playing-card": {},
  "wall-calendar": { axis: "x", rise: 24, shade: 0.35 },
  "coin-toss": { rise: 120, shade: 0.45 },
  "quiet-turn": { rise: 0, shade: 0, drag: false },
} as const satisfies Record<NonNullable<FlipCardProps["preset"]>, Partial<FlipCardProps>>;
