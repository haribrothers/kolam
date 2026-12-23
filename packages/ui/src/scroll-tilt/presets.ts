import type { ScrollTiltProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const scrollTiltPresets = {
  "drafting-table": {},
  "roof-tilt": { angle: 40, scale: 0.8, fade: 0.7 },
  "book-stand": { angle: 12, turn: -24, scale: 0.9, radius: 6 },
  "steep-hill": { angle: 32, scale: 0.88, leave: true, radius: 28 },
} as const satisfies Record<NonNullable<ScrollTiltProps["preset"]>, Partial<ScrollTiltProps>>;
