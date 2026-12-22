import type { VariableTextProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const variableTextPresets = {
  "warm-hand": {},
  "soft-clay": { mode: "pressure", radius: 90 },
  "tide-line": { follow: "scroll", radius: 160 },
  "full-stretch": { fit: true, radius: 200 },
} as const satisfies Record<NonNullable<VariableTextProps["preset"]>, Partial<VariableTextProps>>;
