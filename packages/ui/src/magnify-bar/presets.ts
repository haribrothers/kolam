import type { MagnifyBarProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const magnifyBarPresets = {
  "ripple-shelf": {},
  "single-file": { magnify: 1.9, reach: 90, gap: 6, bounce: 0 },
  "slow-swell": { magnify: 1.35, reach: 340, itemSize: 56, bounce: 0.1 },
  "spring-step": { bounce: 0.9, gap: 14, itemSize: 44, shift: 36 },
  "side-rail": { orientation: "vertical", itemSize: 42, gap: 8, showIndex: true },
} as const satisfies Record<NonNullable<MagnifyBarProps["preset"]>, Partial<MagnifyBarProps>>;
