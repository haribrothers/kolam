// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["flow", "pools", "blinds"])
    .default("flow")
    .meta({ label: "Style", group: "Shape" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Shape" }),
  type: z.enum(["linear", "radial"]).default("linear").meta({ label: "Type", group: "Shape" }),
  blend: z.enum(["soft", "gooey"]).default("soft").meta({ label: "Blend", group: "Shape" }),
  angle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(45)
    .meta({ label: "Angle", group: "Shape", unit: "deg" }),
  bands: z
    .number()
    .int()
    .min(1)
    .max(8)
    .multipleOf(1)
    .default(1)
    .meta({ label: "Bands", group: "Shape" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Softness", group: "Shape" }),
  fold: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Fold", group: "Shape" }),
  scale: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Shape" }),
  count: z
    .number()
    .int()
    .min(1)
    .max(8)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Count", group: "Shape" }),
  size: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Size", group: "Shape" }),
  reach: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Reach", group: "Shape" }),
  stickiness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Stickiness", group: "Shape" }),
  stretch: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Stretch", group: "Shape" }),
  wobble: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Wobble", group: "Shape" }),
  outline: z
    .enum(["none", "line", "rings"])
    .default("none")
    .meta({ label: "Outline", group: "Shape" }),
  lineWidth: z
    .number()
    .min(1)
    .max(8)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Line width", group: "Shape", unit: "px" }),
  ringCount: z
    .number()
    .int()
    .min(1)
    .max(8)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Rings", group: "Shape" }),
  slats: z
    .number()
    .int()
    .min(4)
    .max(40)
    .multipleOf(1)
    .default(16)
    .meta({ label: "Slats", group: "Shape" }),
  minSlatWidth: z
    .number()
    .int()
    .min(8)
    .max(120)
    .multipleOf(4)
    .default(24)
    .meta({ label: "Least slat width", group: "Shape", unit: "px" }),
  litEdge: z.enum(["left", "right"]).default("left").meta({ label: "Lit edge", group: "Shape" }),
  relief: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Relief", group: "Shape" }),
  recede: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Recede", group: "Shape" }),
  bend: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Bend", group: "Shape" }),
  mirror: z.boolean().default(false).meta({ label: "Mirror", group: "Shape" }),
  color1: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-4")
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
  pointerColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Pointer colour", group: "Colour", control: "color-token" }),
  lightColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Strength", group: "Colour" }),
  contrast: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Contrast", group: "Colour" }),
  saturation: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Saturation", group: "Colour" }),
  satin: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Satin", group: "Light" }),
  lightSize: z
    .number()
    .min(0.1)
    .max(1.5)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Light size", group: "Light" }),
  lightSoftness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Light softness", group: "Light" }),
  shine: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Shine", group: "Light" }),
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
    .default(0.3)
    .meta({ label: "Grain", group: "Light" }),
  grainSize: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Grain size", group: "Light", unit: "px" }),
  grainMoves: z.boolean().default(true).meta({ label: "Grain moves", group: "Light" }),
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
  motion: z
    .enum(["drift", "orbit", "rise"])
    .default("drift")
    .meta({ label: "Motion", group: "Movement" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Sway", group: "Movement" }),
  colorSpeed: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Colour speed", group: "Movement" }),
  idleLight: z
    .enum(["wander", "center", "stay"])
    .default("wander")
    .meta({ label: "Idle light", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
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
  catchUp: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Catch up", group: "Pointer" }),
  slatTurn: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Slat turn", group: "Pointer" }),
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
