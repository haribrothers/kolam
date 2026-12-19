import type { PulliNetworkProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliNetworkPresets = {
  "courtyard-thread": {},
  "jasmine-string": {
    count: 60,
    reach: 190,
    curve: 1,
    dotSize: 5,
    lineWidth: 1.5,
    color: "chart-2",
    dotColor: "foreground",
    strength: 0.85,
  },
  "fishing-net": {
    count: 150,
    reach: 120,
    curve: 0.1,
    dotSize: 2,
    lineWidth: 1,
    color: "chart-3",
    dotColor: "chart-3",
  },
  "lamp-festival": {
    count: 50,
    reach: 230,
    curve: 0.45,
    dotSize: 7,
    lineWidth: 3,
    color: "chart-5",
    dotColor: "chart-4",
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<PulliNetworkProps["preset"]>, Partial<PulliNetworkProps>>;
