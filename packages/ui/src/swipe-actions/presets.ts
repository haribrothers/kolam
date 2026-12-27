import type { SwipeActionsProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const swipeActionsPresets = {
  inbox: {},
  "light-touch": { threshold: 48, spring: "bouncy" },
  deliberate: { threshold: 140, spring: "gentle" },
} as const satisfies Record<NonNullable<SwipeActionsProps["preset"]>, Partial<SwipeActionsProps>>;
