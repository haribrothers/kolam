import type { IkatBandsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const ikatBandsPresets = {
  pochampally: {},
  "patola-silk": {
    size: 90,
    feather: 0.3,
    color: "chart-5",
    color2: "chart-4",
    color3: "accent",
  },
  "indigo-warp": {
    direction: "vertical",
    size: 160,
    feather: 0.8,
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-3",
  },
  "river-cloth": {
    size: 200,
    feather: 0.65,
    color: "chart-2",
    color2: "accent",
    color3: "chart-4",
    speed: 0.6,
  },
} as const satisfies Record<NonNullable<IkatBandsProps["preset"]>, Partial<IkatBandsProps>>;
