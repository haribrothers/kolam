import type { EmberFieldProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const emberFieldPresets = {
  hearth: {},
  "ember-tide": {
    style: "wave",
    color: "chart-5",
    color2: "accent",
    color3: "chart-4",
    contrast: 0.6,
    sparks: 0.6,
  },
  "havan-swirl": {
    style: "swirl",
    color: "chart-4",
    color2: "accent",
    color3: "chart-5",
    sparks: 0.5,
    scale: 0.8,
  },
  "old-television": {
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-2",
    finish: "crt",
    sparks: 0,
    scale: 1.4,
  },
  "banked-coals": {
    color: "chart-5",
    color2: "chart-3",
    color3: "accent",
    scale: 1.8,
    contrast: 0.85,
    strength: 0.7,
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<EmberFieldProps["preset"]>, Partial<EmberFieldProps>>;
