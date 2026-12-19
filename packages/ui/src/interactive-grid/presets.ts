import type { InteractiveGridProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const interactiveGridPresets = {
  "courtyard-stones": {},
  "pulli-ripple": {
    cell: "dot",
    effect: "ripple",
    size: 28,
    color: "chart-2",
    edgeColor: "chart-3",
    reach: 260,
  },
  "jasmine-turn": {
    cell: "shape",
    effect: "turn",
    size: 56,
    color: "chart-4",
    edgeColor: "chart-5",
    reach: 170,
  },
  "reed-field": {
    cell: "line",
    effect: "turn",
    size: 30,
    color: "chart-3",
    edgeColor: "chart-2",
    reach: 200,
    lineWidth: 1.5,
  },
} as const satisfies Record<
  NonNullable<InteractiveGridProps["preset"]>,
  Partial<InteractiveGridProps>
>;
