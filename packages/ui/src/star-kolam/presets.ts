import type { StarKolamProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const starKolamPresets = {
  "clear-night": {},
  saptarishi: {
    stars: 90,
    starSize: 2.4,
    figureSize: 270,
    figureEvery: 9,
    color: "chart-4",
    seed: 7,
  },
  "new-moon": {
    stars: 340,
    starSize: 1.2,
    twinkle: 0.9,
    figureSize: 110,
    figureEvery: 4,
    color: "chart-2",
    seed: 56,
  },
  "diwali-sky": {
    stars: 220,
    starSize: 2,
    figureSize: 210,
    figureEvery: 5,
    starColor: "chart-4",
    color: "chart-5",
    seed: 112,
  },
} as const satisfies Record<NonNullable<StarKolamProps["preset"]>, Partial<StarKolamProps>>;
