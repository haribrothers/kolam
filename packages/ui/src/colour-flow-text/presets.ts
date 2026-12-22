import type { ColourFlowTextProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const colourFlowTextPresets = {
  "silk-road": {},
  "colour-pools": { fill: "mesh" },
  festival: { color1: "chart-4", color2: "chart-1", color3: "chart-5", speed: "fast" },
  "picture-window": { fill: "image", speed: "slow" },
} as const satisfies Record<
  NonNullable<ColourFlowTextProps["preset"]>,
  Partial<ColourFlowTextProps>
>;
