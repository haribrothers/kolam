import type { RainRipplesProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const rainRipplesPresets = {
  "first-drops": {},
  "monsoon-noon": {
    rate: 9,
    spread: 110,
    rings: 2,
    tilt: 0.7,
    lineWidth: 1.5,
    speed: 1.3,
  },
  "temple-tank": {
    rate: 1,
    spread: 300,
    rings: 5,
    tilt: 0,
    color: "chart-2",
    lightColor: "accent",
    speed: 0.6,
  },
  "evening-shower": {
    rate: 5,
    spread: 180,
    color: "accent",
    lightColor: "chart-4",
    tilt: 0.65,
  },
} as const satisfies Record<NonNullable<RainRipplesProps["preset"]>, Partial<RainRipplesProps>>;
