import type { ZoomLensProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const zoomLensPresets = {
  "clear-loupe": {},
  "jewellers-eye": { zoom: 3.4, size: 130, bend: 0.4, fringe: 0.15, softness: 0, lag: 0.15 },
  "well-water": { zoom: 1.6, size: 220, bend: 1, fringe: 0.7, softness: 0.6, lag: 0.7 },
  "river-bead": { style: "glass", zoom: 1.6, size: 170, bend: 1 },
  "glass-bangle": { style: "glass", glass: "ring", size: 200, fringe: 0.6 },
  "bottle-glass": { style: "glass", tint: 0.4, color: "chart-2", zoom: 1.8, softness: 0.4 },
} as const satisfies Record<NonNullable<ZoomLensProps["preset"]>, Partial<ZoomLensProps>>;
