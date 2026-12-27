import type { CardToDialogProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const cardToDialogPresets = {
  "reading-table": {},
  "map-table": { size: "lg" },
  "whole-wall": { size: "full" },
  "plain-print": { hint: false },
} as const satisfies Record<NonNullable<CardToDialogProps["preset"]>, Partial<CardToDialogProps>>;
