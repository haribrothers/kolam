import type { GlowOrbProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const glowOrbPresets = {
  "marigold-cloud": {},
  "neelam-drop": {
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-3",
    currents: 1.5,
    glow: 0.5,
    speed: 0.7,
  },
  "gold-bangle": { style: "halo", color: "chart-4", color2: "accent", color3: "chart-5" },
  eclipse: {
    style: "halo",
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-5",
    bleed: 0.95,
    wobble: 0.9,
    trail: 1,
    tiltX: 35,
    tiltY: -25,
    glow: 0.5,
  },
  "storm-lamp": { style: "glass", color: "chart-3", color2: "chart-2", color3: "chart-5" },
  "star-dust": {
    style: "glass",
    color: "accent",
    color2: "chart-4",
    color3: "chart-5",
    rimThreads: 2,
    crackle: 0.15,
    flares: 0.9,
    dustCount: 8000,
    dustMotion: "orbit",
    dustShape: "round",
    fill: 0.85,
    haze: 0.6,
  },
  "silk-thread": { style: "filaments", color: "accent", color2: "chart-3", color3: "chart-5" },
  "peacock-thread": {
    style: "filaments",
    color: "chart-4",
    color2: "chart-2",
    color3: "chart-3",
    count: 5,
    waviness: 0.9,
    spread: 0.9,
    energy: 0.8,
    glass: false,
    height: 1.4,
    scale: 1.15,
  },
  "temple-lamps": {
    style: "rings",
    color: "accent",
    color2: "chart-4",
    color3: "chart-4",
    count: 6,
    fringe: 0,
    grain: 0.3,
  },
  "bronze-bell": {
    style: "rings",
    color: "chart-4",
    color2: "chart-4",
    color3: "accent",
    motion: "ripple",
    grain: 0.1,
    count: 7,
    thickness: 0.6,
    glow: 0.5,
    taper: 0.15,
    spacing: 0.6,
    radius: 0.5,
    tilt: 50,
    rotation: 15,
    fringe: 0.4,
  },
} as const satisfies Record<NonNullable<GlowOrbProps["preset"]>, Partial<GlowOrbProps>>;

/** The preset made for each style, which the style takes when no preset is named. */
export const glowOrbHomes = {
  soft: "marigold-cloud",
  halo: "gold-bangle",
  glass: "storm-lamp",
  filaments: "silk-thread",
  rings: "temple-lamps",
} as const satisfies Record<
  NonNullable<GlowOrbProps["style"]>,
  NonNullable<GlowOrbProps["preset"]>
>;
