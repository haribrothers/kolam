import type { SideHoverProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const sideHoverPresets = {
  "sliding-door": {},
  "soft-curtain": { caption: "fade" },
  "quick-shutter": { spring: "snappy", shift: 0 },
  "train-window": { shift: 24, shade: 0.55 },
} as const satisfies Record<NonNullable<SideHoverProps["preset"]>, Partial<SideHoverProps>>;
