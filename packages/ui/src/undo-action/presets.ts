import type { UndoActionProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const undoActionPresets = {
  "theme-deleted": {},
  "quick-archive": { message: "Conversation archived", duration: 3000, color: "chart-2" },
  "long-wait": { message: "12 files moved to Trash", duration: 15000, showSeconds: true },
} as const satisfies Record<NonNullable<UndoActionProps["preset"]>, Partial<UndoActionProps>>;
