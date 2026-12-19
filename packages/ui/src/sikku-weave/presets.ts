import type { SikkuWeaveProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const sikkuWeavePresets = {
  doorstep: {},
  "rice-flour": {
    columns: 9,
    rows: 6,
    symmetry: "four-way",
    lineWidth: 4,
    dotSize: 4,
    speed: 0.45,
    hold: 10,
  },
  "lamp-trail": {
    columns: 12,
    rows: 7,
    symmetry: "four-way",
    dots: false,
    mode: "trace",
    speed: 1,
    tail: 14,
    pointerGlow: false,
  },
  festival: {
    columns: 12,
    rows: 7,
    symmetry: "rotational",
    loops: 4,
    lineColor: "accent",
    lineColor2: "chart-2",
    lineWidth: 2,
    loopColors: true,
    dotColor: "chart-4",
    mode: "weave",
    speed: 1,
    hold: 3,
  },
  "quiet-grid": {
    columns: 20,
    rows: 11,
    symmetry: "none",
    lineWidth: 1,
    strength: 0.3,
    dotSize: 3,
    mode: "weave",
    speed: 0.35,
    hold: 7,
    pointerRadius: 3,
  },
  "temple-floor": {
    columns: 18,
    rows: 10,
    grid: "diamond",
    symmetry: "rotational",
    curve: 0.85,
    lineColor: "accent",
    dotSize: 2,
    mode: "trace",
    speed: 0.7,
    tail: 18,
  },
} as const satisfies Record<NonNullable<SikkuWeaveProps["preset"]>, Partial<SikkuWeaveProps>>;
