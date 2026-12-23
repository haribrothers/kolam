import type { NavPillProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const navPillPresets = {
  "river-stone": {},
  "shop-shutter": { style: "fill", surface: "solid" },
  "ghee-drop": { style: "gooey", surface: "solid", bounce: 0.6, drops: 12 },
  "rubber-ball": { bounce: 0.9, surface: "solid" },
  "margin-note": { surface: "plain", size: "sm", bounce: 0 },
} as const satisfies Record<NonNullable<NavPillProps["preset"]>, Partial<NavPillProps>>;
