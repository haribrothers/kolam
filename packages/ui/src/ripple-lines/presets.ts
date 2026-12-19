import type { RippleLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const rippleLinesPresets = {
  backwaters: {},
  "veena-strings": {
    mode: "float",
    lines: 26,
    color: "chart-4",
    color2: "chart-5",
    lineWidth: 1.5,
    height: 0.6,
  },
  "monsoon-wind": {
    lines: 64,
    color: "chart-2",
    color2: "chart-3",
    height: 0.9,
    lineWidth: 1.25,
  },
  "palm-fronds": {
    direction: "vertical",
    lines: 54,
    color: "chart-2",
    color2: "chart-4",
    height: 0.7,
  },
} as const satisfies Record<NonNullable<RippleLinesProps["preset"]>, Partial<RippleLinesProps>>;
