import type { KolamFlowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const kolamFlowPresets = {
  "river-of-lines": {},
  "tied-knot": {
    style: "pinched",
    color: "chart-5",
    color2: "accent",
    color3: "chart-4",
    count: 34,
    angle: 0,
  },
  coir: {
    style: "fibres",
    color: "chart-4",
    color2: "accent",
    color3: "chart-4",
    count: 40,
    lineWidth: 1,
    angle: 10,
    glow: 0.2,
  },
  "jasmine-braid": {
    style: "twists",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    count: 24,
    lineWidth: 5,
    angle: -25,
  },
  "moonlit-tide": {
    color: "chart-3",
    color2: "chart-2",
    color3: "foreground",
    count: 44,
    lineWidth: 1,
    bend: 1.6,
    glow: 0.6,
    angle: 20,
    followPointer: true,
  },
} as const satisfies Record<NonNullable<KolamFlowProps["preset"]>, Partial<KolamFlowProps>>;
