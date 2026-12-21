import type { PulliLoaderProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliLoaderPresets = {
  doorstep: {},
  "threshold-grid": { layout: "grid", dots: 3 },
  "long-row": { dots: 9, size: 64 },
} as const satisfies Record<NonNullable<PulliLoaderProps["preset"]>, Partial<PulliLoaderProps>>;
