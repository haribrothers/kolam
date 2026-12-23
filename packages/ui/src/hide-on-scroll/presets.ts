import type { HideOnScrollOptions } from "./styles";

/**
 * Ready-made settings by name, for the `preset` option and the playground's Preset select. The
 * first is the defaults; each other one lists only what it changes.
 */
export const hideOnScrollPresets = {
  "quiet-lintel": {},
  "soft-veil": { exit: "fade", speed: "slow" },
  "tent-flap": { exit: "fold", speed: "slow" },
  "long-read": { offset: 240, speed: "fast" },
  "tide-bar": { edge: "bottom" },
} as const satisfies Record<
  NonNullable<HideOnScrollOptions["preset"]>,
  Partial<HideOnScrollOptions>
>;
