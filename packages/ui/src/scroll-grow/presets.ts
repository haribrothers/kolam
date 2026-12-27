import type { ScrollGrowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scrollGrowPresets = {
  "curtain-up": {},
  "village-gate": { title: "Come in, the door is open", startWidth: 52, zoom: 1.6 },
  "market-poster": {
    title: "Open late",
    titleMotion: "fade",
    startWidth: 70,
    startRadius: 0,
    zoom: 1.1,
    scrim: 0.7,
  },
  "lamp-glow": { startWidth: 24, startRadius: 64, endRadius: 40, zoom: 2, distance: 1.8 },
} as const satisfies Record<NonNullable<ScrollGrowProps["preset"]>, Partial<ScrollGrowProps>>;
