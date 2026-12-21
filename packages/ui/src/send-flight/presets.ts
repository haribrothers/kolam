import type { SendFlightProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const sendFlightPresets = {
  message: {},
  invite: { doneLabel: "Invite sent", flight: "straight" },
  share: { doneLabel: "Shared", retryLabel: "Try again", hold: 0 },
} as const satisfies Record<NonNullable<SendFlightProps["preset"]>, Partial<SendFlightProps>>;
