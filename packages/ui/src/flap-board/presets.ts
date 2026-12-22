import type { FlapBoardProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const flapBoardPresets = {
  platform: {},
  "arrivals-hall": { turns: 4, interval: 4 },
  "ticket-window": { turns: 2, interval: 2 },
} as const satisfies Record<NonNullable<FlapBoardProps["preset"]>, Partial<FlapBoardProps>>;
