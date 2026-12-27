import type { PetalBurstProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const petalBurstPresets = {
  festival: {},
  "marigold-shower": { count: 40, palette: "marigold", power: 140 },
  "jasmine-puff": { count: 16, palette: "jasmine", power: 70, spread: 360 },
  fountain: { count: 32, spread: 90, power: 170 },
} as const satisfies Record<NonNullable<PetalBurstProps["preset"]>, Partial<PetalBurstProps>>;
