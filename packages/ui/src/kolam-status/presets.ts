import type { KolamStatusProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamStatusPresets = {
  doorstep: {},
  publishing: { status: "working", label: "Publishing" },
  published: { status: "done", label: "Published" },
  failed: { status: "error", label: "Couldn't publish" },
} as const satisfies Record<NonNullable<KolamStatusProps["preset"]>, Partial<KolamStatusProps>>;
