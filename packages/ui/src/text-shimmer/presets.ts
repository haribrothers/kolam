import type { TextShimmerProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const textShimmerPresets = {
  silk: {},
  "slow-river": { speed: "slow" },
  "quick-glint": { speed: "fast" },
} as const satisfies Record<NonNullable<TextShimmerProps["preset"]>, Partial<TextShimmerProps>>;
