import type { DaySkyProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const daySkyPresets = {
  "village-morning": {},
  "sea-breeze": {
    skyColor: "chart-2",
    hills: false,
    clouds: 0.9,
    sunSize: 60,
    cycle: 90,
  },
  "summer-haze": {
    skyColor: "chart-4",
    sunSize: 140,
    clouds: 0.2,
    duskColor: "accent",
    strength: 0.7,
  },
  "temple-clock": {
    follow: "clock",
    duskColor: "chart-5",
    sunSize: 100,
  },
} as const satisfies Record<NonNullable<DaySkyProps["preset"]>, Partial<DaySkyProps>>;
