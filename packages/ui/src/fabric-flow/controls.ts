// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["sheen", "satin", "sliced", "veil", "bends", "iridescent", "drape"])
    .default("sheen")
    .meta({ label: "Style", group: "Cloth" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Cloth" }),
  scale: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Cloth" }),
  foldCount: z
    .number()
    .int()
    .min(2)
    .max(10)
    .multipleOf(1)
    .default(5)
    .meta({ label: "Folds", group: "Cloth" }),
  depth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth", group: "Cloth" }),
  ripple: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Ripple", group: "Cloth" }),
  height: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Height", group: "Cloth" }),
  duneSize: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Dune size", group: "Cloth" }),
  duneShape: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Dune shape", group: "Cloth" }),
  turbulence: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Turbulence", group: "Cloth" }),
  relief: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.25)
    .meta({ label: "Relief", group: "Cloth" }),
  waveLayers: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Waves", group: "Cloth" }),
  spacing: z
    .number()
    .int()
    .min(8)
    .max(80)
    .multipleOf(1)
    .default(28)
    .meta({ label: "Spacing", group: "Cloth", unit: "px" }),
  barWidth: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bar width", group: "Cloth" }),
  ribbonHeight: z
    .number()
    .min(0.1)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave thickness", group: "Cloth" }),
  spread: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spread", group: "Cloth" }),
  waveHeight: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave height", group: "Cloth" }),
  cuts: z
    .number()
    .int()
    .min(0)
    .max(12)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Cuts", group: "Cloth" }),
  ribbonWidth: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ribbon width", group: "Cloth" }),
  ribbonCount: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Ribbons", group: "Cloth" }),
  waveCount: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave count", group: "Cloth" }),
  twist: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Twist", group: "Cloth" }),
  fold: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Folds", group: "Cloth" }),
  bend: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Bend", group: "Cloth" }),
  detail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Detail", group: "Cloth" }),
  angle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(35)
    .meta({ label: "Angle", group: "View", unit: "deg" }),
  tilt: z
    .number()
    .int()
    .min(-30)
    .max(30)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Tilt", group: "View", unit: "deg" }),
  eyeHeight: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Eye height", group: "View" }),
  zoom: z
    .number()
    .min(0.5)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Zoom", group: "View" }),
  recede: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Recede", group: "View" }),
  curve: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Curve", group: "View" }),
  position: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Position", group: "View" }),
  blur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Blur", group: "View" }),
  lean: z.number().min(0).max(2).multipleOf(0.05).default(1).meta({ label: "Lean", group: "View" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-5")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Fourth colour", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Fifth colour", group: "Colour", control: "color-token" }),
  shineColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Shine colour", group: "Colour", control: "color-token" }),
  horizonColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Horizon colour", group: "Colour", control: "color-token" }),
  crestColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Crest colour", group: "Colour", control: "color-token" }),
  hueShift: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Hue shift", group: "Colour", unit: "deg" }),
  saturation: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Saturation", group: "Colour" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Light" }),
  contrast: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Contrast", group: "Light" }),
  shine: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Shine", group: "Light" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Softness", group: "Light" }),
  lightAngle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(-35)
    .meta({ label: "Light angle", group: "Light", unit: "deg" }),
  haze: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Haze", group: "Light" }),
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
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sway", group: "Movement" }),
  swell: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Swell", group: "Movement" }),
  reverse: z.boolean().default(false).meta({ label: "Reverse", group: "Movement" }),
  flow: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Flow", group: "Movement" }),
  turn: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Turn", group: "Movement" }),
  heading: z
    .enum(["forward", "back", "both"])
    .default("forward")
    .meta({ label: "Heading", group: "Movement" }),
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
  stir: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Stir", group: "Pointer" }),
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
  ...quietControls,
});
