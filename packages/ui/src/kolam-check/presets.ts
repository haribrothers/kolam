import type { KolamCheckProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamCheckPresets = {
  finished: {},
  "small-tick": { size: 24 },
  "grand-finish": { size: 64 },
} as const satisfies Record<NonNullable<KolamCheckProps["preset"]>, Partial<KolamCheckProps>>;
