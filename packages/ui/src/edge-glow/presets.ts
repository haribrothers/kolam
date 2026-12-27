import type { EdgeGlowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const edgeGlowPresets = {
  "passing-lamp": {},
  "lamp-row": { group: true },
  "ember-hem": { color: "chart-4", size: 140, thickness: 2 },
  "wide-dawn": { color: "chart-5", size: 420, thickness: 1 },
  "temple-arch": { group: true, shape: "svg", size: 180, thickness: 2 },
} as const satisfies Record<NonNullable<EdgeGlowProps["preset"]>, Partial<EdgeGlowProps>>;

/** The preset made for each shape, which the playground starts from. */
export const edgeGlowHomes = {
  card: "lamp-row",
  svg: "temple-arch",
} as const satisfies Record<
  NonNullable<EdgeGlowProps["shape"]>,
  NonNullable<EdgeGlowProps["preset"]>
>;
