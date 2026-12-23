import type { Kolam3DProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolam3DPresets = {
  "rice-flour": {},
  "brass-inlay": {
    material: "brass",
    width: 0.65,
    thickness: 0.2,
    lift: 0.25,
    turn: "sway",
    tilt: 48,
  },
  "glazed-lotus": {
    pattern: "lotus",
    material: "glaze",
    lineColor: "accent",
    dotColor: "foreground",
    width: 0.8,
    thickness: 0.6,
    tilt: 28,
    light: "dawn",
  },
  "night-wave": {
    pattern: "wave",
    material: "glaze",
    lineColor: "chart-2",
    dotColor: "chart-4",
    width: 0.7,
    thickness: 0.45,
    lift: 0.5,
    turn: "sway",
    tilt: 40,
    light: "dusk",
  },
} as const satisfies Record<NonNullable<Kolam3DProps["preset"]>, Partial<Kolam3DProps>>;
