import type { BadgeSwingProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const badgeSwingPresets = {
  "conference-pass": {},
  "foil-guest": {
    finish: "foil",
    metal: "brass",
    strap: "foreground",
    strapText: "GUEST",
    strapWidth: 1.1,
    badgeRadius: 0.5,
    swing: 0.7,
    light: "dawn",
  },
  "studio-key": {
    finish: "matt",
    metal: "graphite",
    strap: "chart-2",
    strapWidth: 0.5,
    strapLength: 0.8,
    size: 0.45,
    badgeRadius: 0.8,
    gravity: 1.4,
    breeze: 0,
  },
  "brushed-press": {
    finish: "brushed",
    orientation: "landscape",
    strap: "chart-4",
    strapText: "PRESS",
    strapWidth: 1.4,
    strapLength: 0.6,
    badgeRadius: 0.1,
    damping: 0.65,
    stretch: 0.15,
  },
} as const satisfies Record<NonNullable<BadgeSwingProps["preset"]>, Partial<BadgeSwingProps>>;
