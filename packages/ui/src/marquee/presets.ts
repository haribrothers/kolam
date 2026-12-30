import type { MarqueeProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const marqueePresets = {
  procession: {},
  "slow-train": { speed: "slow", gap: "lg", edges: "fade" },
  "market-day": { speed: "fast", scrollBoost: true, gap: "sm", edges: "blur" },
  "river-bend": { edges: "bend", gap: "sm", drag: true },
} as const satisfies Record<NonNullable<MarqueeProps["preset"]>, Partial<MarqueeProps>>;
