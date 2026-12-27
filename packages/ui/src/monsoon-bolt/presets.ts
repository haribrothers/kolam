import type { MonsoonBoltProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const monsoonBoltPresets = {
  "first-monsoon": {},
  "banyan-root": {
    color: "chart-4",
    branches: 8,
    jitter: 0.75,
    thickness: 1.6,
    glow: 0.35,
    offsetX: -0.2,
    angle: -15,
  },
  "dry-storm": {
    color: "chart-5",
    bolts: 3,
    spread: 0.9,
    branches: 2,
    thickness: 0.7,
    jitter: 0.35,
  },
  "temple-spires": {
    color: "chart-3",
    angle: 40,
    branches: 6,
    thickness: 1.2,
    glow: 1,
    waver: 0.8,
    offsetX: 0.25,
  },
} as const satisfies Record<NonNullable<MonsoonBoltProps["preset"]>, Partial<MonsoonBoltProps>>;
