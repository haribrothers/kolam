// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens, neutralTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  mode: z.enum(["swell", "float"]).default("swell").meta({ label: "Mode", group: "Lines" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Lines" }),
  scale: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Lines" }),
  lines: z
    .number()
    .int()
    .min(10)
    .max(160)
    .multipleOf(1)
    .default(72)
    .meta({ label: "Lines", group: "Lines" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Lines", unit: "px" }),
  lineStyle: z
    .enum(["solid", "dashed", "dots"])
    .default("solid")
    .meta({ label: "Line style", group: "Lines" }),
  bands: z
    .number()
    .int()
    .min(1)
    .max(3)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Ribbons", group: "Lines" }),
  linesEach: z
    .number()
    .int()
    .min(2)
    .max(24)
    .multipleOf(1)
    .default(10)
    .meta({ label: "Lines each", group: "Lines" }),
  lineGap: z
    .number()
    .int()
    .min(2)
    .max(24)
    .multipleOf(1)
    .default(10)
    .meta({ label: "Line gap", group: "Lines", unit: "px" }),
  angle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(30)
    .meta({ label: "Angle", group: "Shape", unit: "deg" }),
  waveHeight: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave height", group: "Shape" }),
  waveSize: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave size", group: "Shape" }),
  twist: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Twist", group: "Shape" }),
  spread: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spread", group: "Shape" }),
  tilt: z
    .number()
    .int()
    .min(-45)
    .max(45)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt", group: "Shape", unit: "deg" }),
  lean: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Lean", group: "Shape" }),
  color: z
    .enum([...neutralTokens, ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  highlight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Highlight", group: "Light" }),
  highlightWidth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Highlight width", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth blur", group: "Light" }),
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
    .default(0.1)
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
    .default(0.3)
    .meta({ label: "Colour speed", group: "Movement" }),
  scan: z.boolean().default(false).meta({ label: "Scan", group: "Movement" }),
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
  bendStrength: z
    .number()
    .min(-2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Bend strength", group: "Pointer" }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bounce", group: "Pointer" }),
  returnTime: z
    .number()
    .min(0.2)
    .max(4)
    .multipleOf(0.1)
    .default(1.2)
    .meta({ label: "Return time", group: "Pointer", unit: "s" }),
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
