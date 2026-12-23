import type { MenuOverlayProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const menuOverlayPresets = {
  "silk-screens": {},
  "river-pebbles": { style: "bubbles", color: "chart-2", color2: "chart-3" },
  "spice-box": { style: "cards" },
  "side-door": { side: "start", panels: 1, numbers: false, color: "foreground" },
  "open-hand": { style: "cards", openOn: "hover", color: "chart-3", color2: "chart-4" },
} as const satisfies Record<NonNullable<MenuOverlayProps["preset"]>, Partial<MenuOverlayProps>>;
