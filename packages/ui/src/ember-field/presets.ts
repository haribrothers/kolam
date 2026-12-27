import type { EmberFieldProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const emberFieldPresets = {
  "ember-tide": {},
  "neon-temple": {
    thickness: 1.7,
    core: 0.8,
    bend1: 0.65,
    bend2: 0.4,
    angle: -24,
    glow: 0.8,
    color: "chart-2",
    color2: "chart-4",
  },
  "havan-swirl": {
    style: "swirl",
    color: "accent",
    color2: "chart-3",
    color3: "chart-4",
    glow: 0.1,
  },
  "marbled-silk": {
    style: "swirl",
    color: "chart-2",
    color2: "chart-4",
    color3: "chart-2",
    swirl: 1.7,
    detail: 0.9,
    contrast: 0.2,
    turn: -0.4,
    glow: 0.1,
  },
  "old-television": {
    style: "screen",
    finish: "crt",
    color: "chart-2",
    color2: "transparent",
    glow: 0.15,
  },
  "test-card": {
    style: "screen",
    finish: "crt",
    color: "chart-4",
    color2: "chart-5",
    columns: 44,
    tones: 4,
    waveCount: 1.5,
    screenPattern: "slots",
    roundScreen: 0.9,
    fringe: 0.8,
    glow: 0.15,
  },
  hearth: {
    style: "currents",
    glow: 0.15,
    color: "chart-5",
    color2: "accent",
    color3: "chart-4",
  },
  "banked-coals": {
    style: "currents",
    finish: "crt",
    glow: 0.15,
    color: "chart-3",
    color2: "chart-2",
    color3: "transparent",
    scale: 0.7,
    bend: 1.7,
    contrast: 0.7,
    angle: -35,
  },
} as const satisfies Record<NonNullable<EmberFieldProps["preset"]>, Partial<EmberFieldProps>>;

/** The preset made for each style, which the style takes when no preset is named. */
export const emberFieldHomes = {
  wave: "ember-tide",
  swirl: "havan-swirl",
  screen: "old-television",
  currents: "hearth",
} as const satisfies Record<
  NonNullable<EmberFieldProps["style"]>,
  NonNullable<EmberFieldProps["preset"]>
>;
