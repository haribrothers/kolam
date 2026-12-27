import type { MarqueeMenuProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const marqueeMenuPresets = {
  "river-banner": {},
  "night-train": { speed: "fast", stretch: 0.15, follow: 0, color: "chart-2" },
  "warm-honey": { speed: "slow", stretch: 1, follow: 1, color: "chart-4" },
  "quiet-index": { dividers: false, align: "centre", speed: "slow", color: "accent" },
} as const satisfies Record<NonNullable<MarqueeMenuProps["preset"]>, Partial<MarqueeMenuProps>>;
