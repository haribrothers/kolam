import type { TextTraceProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const textTracePresets = {
  "fine-pen": {},
  "drafting-table": { line: "dashed", thickness: 1, speed: "slow" },
  lantern: { trigger: "hover", line: "dashed", thickness: 1 },
  "neon-sign": { fill: false, thickness: 2 },
} as const satisfies Record<NonNullable<TextTraceProps["preset"]>, Partial<TextTraceProps>>;
