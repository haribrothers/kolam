import type { ColourWashProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const colourWashPresets = {
  "holi-morning": {},
  "silk-blinds": { style: "blinds", strength: 0.75 },
  "oil-lamp": { blend: "gooey", color1: "chart-4", color2: "accent", color3: "chart-3" },
  "old-film": { grain: true, strength: 0.4, speed: 0.6 },
} as const satisfies Record<NonNullable<ColourWashProps["preset"]>, Partial<ColourWashProps>>;
