import type { FolderOpenProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const folderOpenPresets = {
  "office-shelf": {},
  "washing-line": { style: "float" },
  "marigold-file": { color: "chart-4", spread: 64 },
  "tight-binder": { spread: 24, spring: "snappy" },
} as const satisfies Record<NonNullable<FolderOpenProps["preset"]>, Partial<FolderOpenProps>>;
