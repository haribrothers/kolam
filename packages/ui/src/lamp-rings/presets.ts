import type { LampRingsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const lampRingsPresets = {
  "temple-lamps": {},
  "wedding-bangles": {
    color1: "chart-4",
    color2: "chart-5",
    color3: "accent",
    count: 12,
    radius: 0.15,
    spacing: 0.2,
    thickness: 0.25,
    taper: 0.15,
    tilt: 55,
  },
  "tank-ripple": {
    motion: "ripple",
    color1: "chart-2",
    color2: "chart-3",
    color3: "chart-2",
    count: 7,
    radius: 0.1,
    spacing: 0.6,
  },
  "bell-tone": {
    motion: "ripple",
    color1: "chart-4",
    color2: "accent",
    color3: "chart-5",
    count: 4,
    radius: 0,
    spacing: 1,
    thickness: 0.6,
    taper: 0,
    glow: 0.9,
  },
  "still-flame": {
    motion: "breathe",
    color1: "chart-4",
    color2: "accent",
    color3: "chart-5",
    count: 5,
  },
  "moon-halo": {
    motion: "breathe",
    color1: "foreground",
    color2: "chart-3",
    color3: "chart-3",
    count: 2,
    radius: 0.45,
    spacing: 0.9,
    thickness: 0.8,
    taper: 0.2,
    rotation: 60,
    fringe: 0.8,
    glow: 1,
  },
} as const satisfies Record<NonNullable<LampRingsProps["preset"]>, Partial<LampRingsProps>>;

/** The preset made for each motion, which the motion takes when no preset is named. */
export const lampRingsHomes = {
  pulse: "temple-lamps",
  ripple: "tank-ripple",
  breathe: "still-flame",
} as const satisfies Record<
  NonNullable<LampRingsProps["motion"]>,
  NonNullable<LampRingsProps["preset"]>
>;
