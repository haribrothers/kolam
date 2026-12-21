import type { DialProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const dialPresets = {
  studio: {},
  amp: { trail: true, size: "lg", label: "Gain", unit: " dB", max: 11, step: 0.5 },
  fine: { trail: true, size: "sm", ticks: false, label: "Opacity", unit: "%" },
} as const satisfies Record<NonNullable<DialProps["preset"]>, Partial<DialProps>>;
