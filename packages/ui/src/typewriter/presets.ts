import type { TypewriterProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const typewriterPresets = {
  letter: {},
  "slow-hand": { speed: "slow" },
  telegram: { speed: "fast", caret: false },
} as const satisfies Record<NonNullable<TypewriterProps["preset"]>, Partial<TypewriterProps>>;
