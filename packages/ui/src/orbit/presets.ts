import type { OrbitProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const orbitPresets = {
  "temple-round": {},
  "evening-star": {
    path: "ellipse",
    depth: 0.75,
    tilt: -14,
    radius: 210,
    itemSize: 64,
  },
  "sikku-walk": { path: "sikku", radius: 190, itemSize: 52, speed: 0.6 },
  "lotus-pond": {
    path: "lotus",
    radius: 210,
    itemSize: 44,
    // Upright, so its petals point up, down and to the sides.
    tilt: 0,
    speed: 0.5,
    direction: "anticlockwise",
  },
  "two-processions": { rings: 2, radius: 200, itemSize: 56, itemShape: "square", speed: 0.75 },
} as const satisfies Record<NonNullable<OrbitProps["preset"]>, Partial<OrbitProps>>;
