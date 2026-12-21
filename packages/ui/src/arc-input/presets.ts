import type { ArcInputProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const arcInputPresets = {
  welcome: {},
  "flat-ish": { curve: 0.06 },
  smile: { curve: 0.22, bend: "smile", label: "Name on the card" },
} as const satisfies Record<NonNullable<ArcInputProps["preset"]>, Partial<ArcInputProps>>;
