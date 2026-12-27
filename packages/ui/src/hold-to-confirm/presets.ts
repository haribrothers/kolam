import type { HoldToConfirmProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const holdToConfirmPresets = {
  archive: {},
  quick: { duration: 0.6, release: 0.25 },
  careful: { duration: 2.4, release: 0.6 },
  remove: { duration: 1.6, tone: "danger", doneLabel: "Removed" },
} as const satisfies Record<NonNullable<HoldToConfirmProps["preset"]>, Partial<HoldToConfirmProps>>;
