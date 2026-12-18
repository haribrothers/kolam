import type { PulliFieldProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliFieldPresets = {
  courtyard: {},
  festival: { shape: "shapes", columns: 21, rows: 13, dotSize: 8, crest: "chart-3" },
  rainfall: {
    shape: "line",
    columns: 25,
    rows: 11,
    dotColor: "border",
    crest: "chart-2",
    effect: "stipple",
    waveSpeed: "slow",
  },
  "chalk-dust": {
    shape: "square",
    columns: 31,
    rows: 19,
    dotSize: 3,
    dotColor: "muted-foreground",
    effect: "stipple",
  },
} as const satisfies Record<NonNullable<PulliFieldProps["preset"]>, Partial<PulliFieldProps>>;
