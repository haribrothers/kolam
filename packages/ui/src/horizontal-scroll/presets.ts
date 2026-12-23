import type { HorizontalScrollProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const horizontalScrollPresets = {
  "train-window": {},
  "shop-street": { panelWidth: 36, gap: 10, pace: 1.6 },
  "museum-wall": { panelWidth: 86, gap: 72, recede: 0.18 },
  "loom-cards": { panelWidth: 50, gap: 0, pace: 0.7, recede: 0.3, progress: false },
} as const satisfies Record<
  NonNullable<HorizontalScrollProps["preset"]>,
  Partial<HorizontalScrollProps>
>;
