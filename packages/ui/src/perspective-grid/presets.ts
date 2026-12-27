import type { PerspectiveGridProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const perspectiveGridPresets = {
  "temple-courtyard": {},
  "salt-pans": {
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-2",
    cells: 26,
    horizon: 26,
    lineWidth: 1,
    lineStyle: "dots",
    depth: 0.7,
    reflection: 1,
    scan: true,
    scanTo: "near",
    speed: 0.5,
  },
  "long-corridor": {
    shape: "room",
    color: "chart-3",
    color2: "accent",
    color3: "chart-2",
    scan: true,
    glow: 0.45,
  },
  "lamp-gallery": {
    shape: "room",
    color: "chart-4",
    color2: "chart-5",
    color3: "chart-5",
    cells: 9,
    lineWidth: 2,
    depth: 0.55,
    depthFade: 0.5,
    reflection: 1,
    scan: true,
    scanTo: "both",
    scanTime: 3,
    scanPause: 1,
    scanWidth: 1.3,
    glow: 0.5,
  },
} as const satisfies Record<
  NonNullable<PerspectiveGridProps["preset"]>,
  Partial<PerspectiveGridProps>
>;

/** The preset made for each shape, which the shape takes when no preset is named. */
export const perspectiveGridHomes = {
  floor: "temple-courtyard",
  room: "long-corridor",
} as const satisfies Record<
  NonNullable<PerspectiveGridProps["shape"]>,
  NonNullable<PerspectiveGridProps["preset"]>
>;
