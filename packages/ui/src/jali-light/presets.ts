import type { JaliLightProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const jaliLightPresets = {
  "palace-window": {},
  "honeycomb-hall": {
    pattern: "hexagon",
    color: "accent",
    shadeColor: "chart-5",
    size: 90,
  },
  "garden-trellis": {
    pattern: "lattice",
    color: "chart-2",
    shadeColor: "chart-3",
    slant: 0.75,
    softness: 0.6,
  },
  "noon-court": {
    size: 170,
    slant: 0.1,
    softness: 0.15,
    color: "chart-4",
    shadeColor: "accent",
    strength: 0.6,
  },
} as const satisfies Record<NonNullable<JaliLightProps["preset"]>, Partial<JaliLightProps>>;
