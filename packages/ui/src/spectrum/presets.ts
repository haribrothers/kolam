import type { SpectrumProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const spectrumPresets = {
  "temple-glass": {},
  "festival-burst": {
    style: "burst",
    position: 0.5,
    spread: 0.6,
  },
  "cut-glass": {
    style: "mosaic",
    spread: 0.4,
    strength: 0.8,
  },
  "mica-shards": {
    style: "shards",
    spread: 0.5,
    strength: 0.75,
  },
  "evening-prism": {
    position: 0.5,
    spread: 0.9,
    softness: 0.8,
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-3",
    color4: "chart-5",
    color5: "chart-4",
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<SpectrumProps["preset"]>, Partial<SpectrumProps>>;
