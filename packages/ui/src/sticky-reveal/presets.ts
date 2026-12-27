import type { StickyRevealProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const stickyRevealPresets = {
  "court-steps": {},
  "river-turn": { effect: "slide", side: "start", radius: 32 },
  "dye-strip": { effect: "wipe", aspect: "landscape", radius: 0, numbers: true },
  "window-seat": { effect: "wipe", side: "start", aspect: "square", radius: 200, numbers: true },
} as const satisfies Record<NonNullable<StickyRevealProps["preset"]>, Partial<StickyRevealProps>>;
