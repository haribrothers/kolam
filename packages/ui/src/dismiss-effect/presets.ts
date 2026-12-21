import type { DismissEffectProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const dismissEffectPresets = {
  "chindi-strips": {},
  "paper-ball": { style: "crumple" },
  "torn-note": { style: "tear" },
} as const satisfies Record<NonNullable<DismissEffectProps["preset"]>, Partial<DismissEffectProps>>;
