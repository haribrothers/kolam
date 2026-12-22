import type { TextAlongPathProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const textAlongPathPresets = {
  "resting-thread": {},
  "temple-ribbon": { loop: true, band: true, repeat: true, draggable: true },
  "lotus-round": { path: "lotus", loop: true, repeat: true, speed: "slow" },
  river: { path: "wave", loop: true, band: true, bandColor: "accent" },
} as const satisfies Record<NonNullable<TextAlongPathProps["preset"]>, Partial<TextAlongPathProps>>;
