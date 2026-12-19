// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  // <controls>
  style: z
    .enum(["lines", "pinched", "fibres", "flux", "twists"])
    .default("lines")
    .meta({ label: "Style", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  count: z
    .number()
    .int()
    .min(1)
    .max(160)
    .multipleOf(1)
    .default(90)
    .meta({ label: "Count", group: "Look" }),
  layers: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Layers", group: "Look" }),
  fibresEach: z
    .number()
    .int()
    .min(8)
    .max(120)
    .multipleOf(1)
    .default(72)
    .meta({ label: "Fibres each", group: "Look" }),
  fibre: z
    .enum(["dots", "dashes", "lines"])
    .default("dots")
    .meta({ label: "Fibre", group: "Look" }),
  dotDensity: z
    .number()
    .min(0.3)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Dot density", group: "Look" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(8)
    .multipleOf(0.25)
    .default(1.25)
    .meta({ label: "Line width", group: "Look", unit: "px" }),
  scale: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Look" }),
  angle: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(1)
    .default(-12)
    .meta({ label: "Angle", group: "Look", unit: "deg" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Softness", group: "Look" }),
  height: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Height", group: "Look" }),
  gap: z.number().min(0.2).max(2).multipleOf(0.05).default(1).meta({ label: "Gap", group: "Look" }),
  folds: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(2.4)
    .meta({ label: "Folds", group: "Look" }),
  split: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Split", group: "Look" }),
  fray: z.number().min(0).max(1).multipleOf(0.05).default(0).meta({ label: "Fray", group: "Look" }),
  taper: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Taper", group: "Look" }),
  crossings: z
    .number()
    .int()
    .min(1)
    .max(4)
    .multipleOf(1)
    .default(1)
    .meta({ label: "Crossings", group: "Look" }),
  waveCount: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Wave count", group: "Look" }),
  pinch: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Pinch", group: "Look" }),
  spread: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spread", group: "Look" }),
  position: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Position", group: "Look" }),
  depth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth", group: "Look" }),
  mirror: z.boolean().default(true).meta({ label: "Mirror", group: "Look" }),
  twist: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Twist", group: "Look" }),
  cutEnds: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Cut ends", group: "Look" }),
  volume: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Volume", group: "Look" }),
  recede: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Recede", group: "Look" }),
  turbulence: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Turbulence", group: "Look" }),
  fluidity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Fluidity", group: "Look" }),
  edgeWidth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Edge width", group: "Look" }),
  sharpness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Sharpness", group: "Look" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-5")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("chart-3")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 4", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 5", group: "Colour", control: "color-token" }),
  blendColors: z
    .enum(["depth", "along", "across"])
    .default("depth")
    .meta({ label: "Blend colours", group: "Colour" }),
  coreColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Core colour", group: "Colour", control: "color-token" }),
  foldColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Fold colour", group: "Colour", control: "color-token" }),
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
    .default(0.4)
    .meta({ label: "Glow", group: "Light" }),
  glowReach: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Glow reach", group: "Light" }),
  foldLight: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Fold light", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth blur", group: "Light" }),
  focus: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Focus", group: "Light" }),
  dust: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Dust", group: "Light" }),
  sparkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sparkle", group: "Light" }),
  shimmer: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Shimmer", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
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
    .default(0.5)
    .meta({ label: "Sway", group: "Movement" }),
  roll: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Roll", group: "Movement" }),
  drift: z
    .number()
    .min(-2)
    .max(2)
    .multipleOf(0.1)
    .default(0.5)
    .meta({ label: "Drift", group: "Movement" }),
  pulses: z
    .number()
    .int()
    .min(0)
    .max(6)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Pulses", group: "Movement" }),
  flowTo: z
    .enum(["down", "up", "left", "right"])
    .default("down")
    .meta({ label: "Flow to", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerEffect: z
    .enum(["steer", "part", "focus"])
    .default("steer")
    .meta({ label: "Pointer effect", group: "Pointer" }),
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
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  pointerLag: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Pointer lag", group: "Pointer" }),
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
  // </controls>
  ...quietControls,
});
