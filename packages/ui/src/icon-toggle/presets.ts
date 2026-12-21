import type { IconToggleProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const iconTogglePresets = {
  like: {},
  follow: { icon: "bell", label: "Follow", showLabel: true },
  favourite: { icon: "star", label: "Favourite", color: "chart-4" },
  save: { icon: "bookmark", label: "Save", burst: false, color: "foreground" },
} as const satisfies Record<NonNullable<IconToggleProps["preset"]>, Partial<IconToggleProps>>;
