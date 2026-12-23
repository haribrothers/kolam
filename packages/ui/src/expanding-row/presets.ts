import type { ExpandingRowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const expandingRowPresets = {
  "temple-pillars": {},
  "old-shutters": { gap: 2, radius: 0, expandTo: 66, parallax: 1, greyscale: true },
  "long-shelves": { orientation: "vertical", gap: 6, radius: 12, expandTo: 44, parallax: 0.8 },
  "paper-tabs": {
    trigger: "click",
    gap: 14,
    radius: 28,
    expandTo: 58,
    labels: false,
    parallax: 0.2,
  },
} as const satisfies Record<NonNullable<ExpandingRowProps["preset"]>, Partial<ExpandingRowProps>>;
