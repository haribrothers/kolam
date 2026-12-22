import type { TiltCardProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const tiltCardPresets = {
  "shop-window": {},
  "palm-leaf": { maxTilt: 4, lift: 8, glare: 0.1, glareSize: 90 },
  "carrom-board": { maxTilt: 16, lift: 48, glare: 0.25, glareSize: 45 },
  "swing-door": { maxTilt: 12, axis: "sideways", glare: 0.2 },
} as const satisfies Record<NonNullable<TiltCardProps["preset"]>, Partial<TiltCardProps>>;
