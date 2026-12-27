import type { EdgeTraceProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const edgeTracePresets = {
  "thread-of-light": {},
  "gold-thread": { color: "chart-4", tail: 0.6, thickness: 1 },
  "monsoon-wire": { style: "electric" },
  "festival-star": { style: "star" },
} as const satisfies Record<NonNullable<EdgeTraceProps["preset"]>, Partial<EdgeTraceProps>>;

/** The preset made for each style, which the playground starts from. */
export const edgeTraceHomes = {
  beam: "thread-of-light",
  electric: "monsoon-wire",
  star: "festival-star",
} as const satisfies Record<
  NonNullable<EdgeTraceProps["style"]>,
  NonNullable<EdgeTraceProps["preset"]>
>;
