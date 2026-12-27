import type { PulliRevealProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const pulliRevealPresets = {
  "threshold-dots": {},
  "film-poster": { mode: "four-ink", cell: 7, angle: 14, radius: 150, linger: 1.8 },
  "rice-flour": { effect: "stipple", radius: 140, softness: 0.8 },
  "mosaic-floor": { effect: "pixel", trigger: "hover", cell: 5, bounce: 0.5 },
  "monsoon-glass": { effect: "blur", radius: 140, softness: 0.9, linger: 2.4 },
  "slow-kiln": { effect: "stages", trigger: "hover", cell: 6 },
} as const satisfies Record<NonNullable<PulliRevealProps["preset"]>, Partial<PulliRevealProps>>;
