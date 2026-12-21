import type { LightPourProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const lightPourPresets = {
  jharokha: {},
  "gold-leaf": {
    color: "chart-4",
    position: 0.85,
    haze: 0.9,
    beamWidth: 1.7,
    flare: 1.7,
    spread: 1.6,
    spill: 0.95,
    specks: 2,
    streaks: 1.5,
    dotTexture: 0.85,
  },
  moonbeam: {
    color: "chart-2",
    position: 0.35,
    beamWidth: 0.5,
    flare: 0.45,
    spread: 0.55,
    spill: 0.9,
    haze: 1,
    brightness: 1.35,
    specks: 0.4,
    streaks: 0.4,
    breathe: 0.85,
  },
  "kumkum-dusk": {
    color: "chart-5",
    position: 0.45,
    beamWidth: 2.4,
    flare: 2,
    spill: 1,
    haze: 0.25,
    dotTexture: 0.15,
    brightness: 1.25,
  },
  "monsoon-mist": {
    color: "chart-3",
    position: 0.7,
    spread: 2,
    haze: 1,
    brightness: 1.1,
    streaks: 2,
    specks: 0.7,
    dotTexture: 0.6,
    flow: 1.6,
  },
} as const satisfies Record<NonNullable<LightPourProps["preset"]>, Partial<LightPourProps>>;
