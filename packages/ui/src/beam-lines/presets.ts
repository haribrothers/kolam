import type { BeamLinesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const beamLinesPresets = {
  "silk-thread": {},
  "temple-laser": { style: "laser", curve: 0, color: "chart-2" },
  "monsoon-lightning": { style: "arcs", curve: 0.1, color: "chart-4" },
  "festival-wires": { curve: 0.6, width: 4, color: "chart-3", speed: 1.5 },
} as const satisfies Record<NonNullable<BeamLinesProps["preset"]>, Partial<BeamLinesProps>>;
