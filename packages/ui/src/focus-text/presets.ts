import type { FocusTextProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const focusTextPresets = {
  "reading-glass": {},
  viewfinder: { frame: true, loop: true, blur: 3 },
  "slow-breath": { loop: true, blur: 4, speed: "slow" },
} as const satisfies Record<NonNullable<FocusTextProps["preset"]>, Partial<FocusTextProps>>;
