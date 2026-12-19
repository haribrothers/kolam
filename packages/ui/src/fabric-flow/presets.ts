import type { FabricFlowProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const fabricFlowPresets = {
  "silk-sari": {},
  "zari-satin": {
    style: "satin",
    color: "chart-4",
    color2: "chart-5",
    color3: "accent",
    angle: -20,
    shine: 0.7,
    scale: 0.9,
  },
  "handloom-slats": {
    style: "sliced",
    color: "chart-3",
    color2: "chart-2",
    color3: "chart-4",
    angle: 10,
    speed: 0.7,
  },
  "gauze-curtain": {
    style: "veil",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-2",
    strength: 0.8,
    speed: 0.6,
  },
  "ribbon-dance": {
    style: "bends",
    color: "chart-5",
    color2: "chart-4",
    color3: "chart-2",
    angle: 35,
    shine: 0.3,
  },
  "peacock-shot": {
    style: "iridescent",
    color: "chart-2",
    color2: "chart-3",
    color3: "chart-5",
    angle: -40,
    scale: 1.2,
    shine: 0.6,
  },
} as const satisfies Record<NonNullable<FabricFlowProps["preset"]>, Partial<FabricFlowProps>>;
