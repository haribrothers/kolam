import type { StarStreaksProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const starStreaksPresets = {
  "clear-night": {},
  "first-rain": {
    count: 40,
    angle: 72,
    length: 70,
    color: "chart-2",
    tailColor: "chart-2",
    speed: 2,
  },
  "diwali-sky": { count: 24, length: 220, width: 2, color: "chart-4", tailColor: "chart-3" },
} as const satisfies Record<NonNullable<StarStreaksProps["preset"]>, Partial<StarStreaksProps>>;
