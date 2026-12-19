import type { LoomWeaveProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const loomWeavePresets = {
  "madras-check": {},
  "kanchi-silk": {
    weave: "twill",
    size: 9,
    color: "chart-5",
    color2: "chart-4",
    color3: "chart-5",
    speed: "fast",
  },
  "indigo-khadi": {
    size: 20,
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-3",
    strength: 0.7,
    speed: "slow",
  },
  "temple-blanket": {
    weave: "diamond",
    size: 12,
    color: "chart-2",
    color2: "accent",
    color3: "chart-4",
  },
} as const satisfies Record<NonNullable<LoomWeaveProps["preset"]>, Partial<LoomWeaveProps>>;
