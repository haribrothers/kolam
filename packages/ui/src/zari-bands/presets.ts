import type { ZariBandsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const zariBandsPresets = {
  "temple-silk": {},
  "wedding-zari": {
    bandWidth: 64,
    angle: 60,
    rippleLength: 150,
    rippleDepth: 1.3,
    sheen: 2,
    crispness: 0.85,
    backLight: 0.6,
    glow: 0.8,
    color: "chart-4",
    color2: "chart-5",
  },
  satin: {
    bandWidth: 260,
    angle: 20,
    rippleLength: 380,
    rippleDepth: 1.2,
    sheen: 1.9,
    crispness: 0.15,
    backLight: 0.55,
    grain: 0.1,
    color: "chart-5",
    color2: "chart-1",
    speed: 0.8,
  },
  copper: {
    bandWidth: 92,
    angle: 90,
    gap: 6,
    turn: 0.7,
    rippleLength: 420,
    rippleDepth: 1.1,
    sheen: 1.7,
    crispness: 0.7,
    backLight: 0.7,
    color: "chart-1",
    color2: "chart-4",
  },
  moonlit: {
    bandWidth: 76,
    angle: 150,
    rippleLength: 520,
    turn: 0.3,
    rippleDepth: 1,
    sheen: 1.7,
    crispness: 0.65,
    backLight: 0.6,
    glow: 1,
    color: "chart-3",
    color2: "chart-2",
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<ZariBandsProps["preset"]>, Partial<ZariBandsProps>>;
