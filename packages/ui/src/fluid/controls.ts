// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  look: z
    .enum(["ether", "molten", "chrome", "ferro", "heat", "rangoli"])
    .default("ether")
    .meta({ label: "Look", group: "Look", optionLabels: { ferro: "Ferrofluid" } }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  area: z.enum(["section", "page"]).default("section").meta({ label: "Area", group: "Look" }),
  scale: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Look" }),
  detail: z
    .number()
    .int()
    .min(1)
    .max(8)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Detail", group: "Look" }),
  threadWidth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Thread width", group: "Look" }),
  angle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Angle", group: "Look", unit: "deg" }),
  offsetX: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Offset across", group: "Look" }),
  offsetY: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Offset down", group: "Look" }),
  foldX: z
    .number()
    .min(0.5)
    .max(8)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Folds across", group: "Look" }),
  foldY: z
    .number()
    .min(0.5)
    .max(8)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Folds down", group: "Look" }),
  ribbonWidth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ribbon width", group: "Look" }),
  depth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth", group: "Look" }),
  spikeHeight: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spike height", group: "Look" }),
  sharpness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Sharpness", group: "Look" }),
  tilt: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(1)
    .default(48)
    .meta({ label: "Tilt", group: "Look", unit: "deg" }),
  source: z
    .enum(["bottom", "top", "left", "right", "center"])
    .default("bottom")
    .meta({ label: "Source", group: "Look", optionLabels: { center: "Centre" } }),
  spacing: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spacing", group: "Look" }),
  spread: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Spread", group: "Look" }),
  stretch: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1.4)
    .meta({ label: "Stretch", group: "Look" }),
  fill: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Fill", group: "Look" }),
  color1: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  color4: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Fourth colour", group: "Colour", control: "color-token" }),
  color5: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Fifth colour", group: "Colour", control: "color-token" }),
  coreColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Core colour", group: "Colour", control: "color-token" }),
  ground: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Ground", group: "Colour", control: "color-token" }),
  colorUse: z
    .enum(["speed", "order", "shift", "rainbow"])
    .default("speed")
    .meta({
      label: "Colour use",
      group: "Colour",
      optionLabels: { speed: "By flow speed", order: "In order", shift: "Shifting" },
    }),
  warmth: z
    .enum(["even", "hot", "cool"])
    .default("even")
    .meta({ label: "Warmth", group: "Colour" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Colour" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Grain", group: "Colour" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Colour" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Speed", group: "Flow" }),
  flow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Flow", group: "Flow" }),
  turbulence: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Turbulence", group: "Flow" }),
  swirl: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Swirl", group: "Flow" }),
  thickness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.25)
    .meta({ label: "Thickness", group: "Flow" }),
  persistence: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Persistence", group: "Flow" }),
  drift: z
    .enum(["around", "down", "up", "left", "right", "none"])
    .default("around")
    .meta({ label: "Drift", group: "Flow" }),
  driftSpeed: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Drift speed", group: "Flow" }),
  autoStir: z.boolean().default(true).meta({ label: "Stir itself", group: "Flow" }),
  autoStrength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Stir strength", group: "Flow" }),
  bounceEdges: z.boolean().default(false).meta({ label: "Bounce off the edges", group: "Flow" }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Bounce", group: "Flow" }),
  flowTo: z
    .enum(["down", "up", "left", "right", "none"])
    .default("down")
    .meta({ label: "Roll", group: "Flow" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Flow" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Glow", group: "Light" }),
  shading: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Shading", group: "Light" }),
  haze: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Haze", group: "Light" }),
  roughness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Roughness", group: "Light" }),
  lightTurn: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Light turn", group: "Light" }),
  shimmer: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Shimmer", group: "Light" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer strength", group: "Pointer" }),
  pointerSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  force: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Force", group: "Pointer" }),
  momentum: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Momentum", group: "Pointer" }),
  addPowder: z.boolean().default(false).meta({ label: "Add colour", group: "Pointer" }),
  magnetism: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Magnetism", group: "Pointer" }),
  catchUp: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Catch-up time", group: "Pointer", unit: "s" }),
  clickSplash: z.boolean().default(true).meta({ label: "Click splash", group: "Pointer" }),
  splashSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Splash size", group: "Pointer" }),
  rippleStrength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Ripple strength", group: "Pointer" }),
  rippleSize: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ripple size", group: "Pointer" }),
  ...quietControls,
  start: z
    .enum(["none", "rangoli", "bloom"])
    .default("none")
    .meta({ label: "Start", group: "Entrance", optionLabels: { none: "Already flowing" } }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  seed: z.number().int().min(1).max(999).default(108).meta({ label: "Seed", group: "Entrance" }),
});
