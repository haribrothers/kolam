// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  shape: z.enum(["square", "round"]).default("square").meta({ label: "Shape", group: "Tiles" }),
  cell: z
    .number()
    .int()
    .min(24)
    .max(160)
    .multipleOf(4)
    .default(64)
    .meta({ label: "Cell", group: "Tiles", unit: "px" }),
  gap: z
    .number()
    .int()
    .min(0)
    .max(16)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Gap", group: "Tiles", unit: "px" }),
  roundness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Roundness", group: "Tiles" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Softness", group: "Tiles" }),
  bulge: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bulge", group: "Tiles" }),
  gloss: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Gloss", group: "Tiles" }),
  color: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Tile colour", group: "Tiles", control: "color-token" }),
  height: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Height", group: "Surface" }),
  waveSize: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave size", group: "Surface" }),
  angle: z
    .number()
    .int()
    .min(0)
    .max(90)
    .multipleOf(1)
    .default(35)
    .meta({ label: "Angle", group: "Surface", unit: "deg" }),
  tilt: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Tilt", group: "Surface" }),
  zoom: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Zoom", group: "Surface" }),
  depth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth", group: "Surface" }),
  lighting: z
    .enum(["split", "behind", "above"])
    .default("split")
    .meta({ label: "Lighting", group: "Light" }),
  light1: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light 1", group: "Light", control: "color-token" }),
  light2: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Light 2", group: "Light", control: "color-token" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Light" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Glow", group: "Light" }),
  scale: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Grain", group: "Light" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Light" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Light" }),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(108)
    .meta({ label: "Seed", group: "Light" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Light" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  pulse: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pulse", group: "Pulses" }),
  pulseSpeed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pulse speed", group: "Pulses" }),
  pulseGap: z
    .number()
    .min(1)
    .max(20)
    .multipleOf(0.5)
    .default(6)
    .meta({ label: "Pulse gap", group: "Pulses", unit: "s" }),
  pulseWidth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pulse width", group: "Pulses" }),
  pulseFrom: z
    .enum(["center", "random"])
    .default("center")
    .meta({ label: "Pulse from", group: "Pulses" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer pull", group: "Pointer" }),
  pointerSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  pointerEffect: z
    .enum(["rise", "press"])
    .default("rise")
    .meta({ label: "Pointer effect", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  ...quietControls,
});
