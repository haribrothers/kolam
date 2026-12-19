// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  shape: z
    .enum(["curtain", "wave", "bands"])
    .default("curtain")
    .meta({ label: "Shape", group: "Shape" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Shape" }),
  scale: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Shape" }),
  origin: z.enum(["top", "bottom"]).default("top").meta({ label: "Origin", group: "Shape" }),
  height: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Height", group: "Shape" }),
  position: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Position", group: "Shape" }),
  waveHeight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Wave height", group: "Shape" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Softness", group: "Shape" }),
  layers: z
    .number()
    .int()
    .min(1)
    .max(3)
    .multipleOf(1)
    .default(1)
    .meta({ label: "Layers", group: "Shape" }),
  ripple: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Ripple", group: "Shape" }),
  detail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Detail", group: "Shape" }),
  spread: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Spread", group: "Shape" }),
  tilt: z
    .number()
    .int()
    .min(-45)
    .max(45)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Tilt", group: "Shape", unit: "deg" }),
  layerOffset: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Layer offset", group: "Shape" }),
  angle: z
    .number()
    .int()
    .min(60)
    .max(120)
    .multipleOf(1)
    .default(100)
    .meta({ label: "Angle", group: "Shape", unit: "deg" }),
  bands: z
    .number()
    .int()
    .min(2)
    .max(6)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Bands", group: "Shape" }),
  color1: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-3")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("chart-1")
    .meta({ label: "Fourth colour", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("chart-4")
    .meta({ label: "Fifth colour", group: "Colour", control: "color-token" }),
  rainbow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Rainbow", group: "Colour" }),
  intensity: z
    .enum(["normal", "soft"])
    .default("normal")
    .meta({ label: "Intensity", group: "Light" }),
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
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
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
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  colorSpeed: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Colour speed", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer pull", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(108)
    .meta({ label: "Seed", group: "Entrance" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  ...quietControls,
});
