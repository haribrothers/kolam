import type { GlowCardProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const glowCardPresets = {
  lamp: {},
  ember: { glowSize: 40, intensity: 0.35, glow: "chart-4" },
  moonrise: { glowSize: 90, intensity: 0.1, glow: "foreground" },
  "rangoli-powder": { light: "pulli" },
  "mica-dust": {
    light: "pulli",
    dotShape: "diamond",
    dotSize: 2.5,
    dotGap: 5,
    from: "pointer",
    spreadTime: 1.2,
    twinkle: 1,
    glow: "foreground",
    intensity: 0.1,
    color1: "foreground",
    color2: "muted-foreground",
    color3: "chart-3",
  },
  "festival-tiles": {
    light: "pulli",
    dotShape: "square",
    dotSize: 5,
    dotGap: 9,
    spreadTime: 0.6,
    twinkle: 0.5,
    glow: "chart-2",
    color1: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
  },
  "firefly-grove": {
    light: "pulli",
    trigger: "always",
    dotSize: 4,
    dotGap: 13,
    twinkle: 1,
    swell: 1,
    middleFade: 0.7,
    glow: "chart-4",
    color1: "chart-4",
    color2: "chart-4",
    color3: "chart-2",
  },
} as const satisfies Record<NonNullable<GlowCardProps["preset"]>, Partial<GlowCardProps>>;

/** The preset made for each light, which the light takes when no preset is named. */
export const glowCardHomes = {
  soft: "lamp",
  pulli: "rangoli-powder",
} as const satisfies Record<
  NonNullable<GlowCardProps["light"]>,
  NonNullable<GlowCardProps["preset"]>
>;
