import type { SplitRevealProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const splitRevealPresets = {
  sunrise: {},
  "morning-mist": { effect: "blur", speed: "slow" },
  "folding-screen": { effect: "fold", by: "line", speed: "slow" },
  "temple-echo": { effect: "echo", speed: "slow" },
  "bead-string": { by: "letter", order: "centre" },
} as const satisfies Record<NonNullable<SplitRevealProps["preset"]>, Partial<SplitRevealProps>>;
