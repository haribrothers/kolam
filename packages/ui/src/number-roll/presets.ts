import type { NumberRollProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const numberRollPresets = {
  ledger: {},
  headline: { format: "compact" },
} as const satisfies Record<NonNullable<NumberRollProps["preset"]>, Partial<NumberRollProps>>;
