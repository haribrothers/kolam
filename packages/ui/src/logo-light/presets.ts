import type { LogoLightProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const logoLightPresets = {
  "pen-stroke": {},
  "night-sign": { style: "glow", radius: 120 },
  "loose-wire": { style: "spark", color: "chart-3", color2: "chart-2", radius: 140 },
  "temple-bell": { style: "liquid", color: "chart-3", color2: "chart-2" },
  "brass-lamp": { style: "liquid", color: "chart-4", color2: "accent", strength: 1.3, speed: 0.6 },
  "milk-sweet": { style: "jelly", radius: 80 },
  "steamed-window": { style: "blur", radius: 90, strength: 1.2 },
} as const satisfies Record<NonNullable<LogoLightProps["preset"]>, Partial<LogoLightProps>>;
