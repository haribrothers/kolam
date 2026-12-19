// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["pyramid", "burst", "mosaic", "shards", "refract"])
    .default("pyramid")
    .meta({ label: "Style", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  scale: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Look" }),
  height: z
    .number()
    .min(0.4)
    .max(1.4)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Height", group: "Look" }),
  baseWidth: z
    .number()
    .min(0.3)
    .max(1.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Base width", group: "Look" }),
  zoom: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Zoom", group: "Look" }),
  rays: z
    .number()
    .int()
    .min(0)
    .max(60)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Rays", group: "Look" }),
  rayWidth: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ray width", group: "Look" }),
  core: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Core", group: "Look" }),
  bend: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Bend", group: "Look" }),
  tileSize: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Tile size", group: "Look" }),
  gap: z
    .number()
    .min(0)
    .max(0.4)
    .multipleOf(0.01)
    .default(0.08)
    .meta({ label: "Gap", group: "Look" }),
  roundness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Roundness", group: "Look" }),
  bevel: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bevel", group: "Look" }),
  rotation: z
    .number()
    .int()
    .min(-45)
    .max(45)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Rotation", group: "Look", unit: "deg" }),
  scatter: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Scatter", group: "Look" }),
  swirl: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Swirl", group: "Look" }),
  ripple: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Ripple", group: "Look" }),
  bands: z
    .number()
    .min(0.4)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Bands", group: "Look" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Softness", group: "Look" }),
  print: z.enum(["none", "glyphs", "dots"]).default("none").meta({ label: "Print", group: "Look" }),
  printSize: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Print size", group: "Look" }),
  count: z
    .number()
    .int()
    .min(100)
    .max(2400)
    .multipleOf(50)
    .default(1300)
    .meta({ label: "Count", group: "Look" }),
  shardSize: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Shard size", group: "Look" }),
  material: z.enum(["glass", "chrome"]).default("glass").meta({ label: "Material", group: "Look" }),
  placement: z
    .enum(["full", "left", "right", "center"])
    .default("full")
    .meta({ label: "Placement", group: "Look" }),
  spread: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spread", group: "Look" }),
  twist: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Twist", group: "Look" }),
  position: z
    .number()
    .min(0.2)
    .max(0.8)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Position", group: "Look" }),
  markers: z
    .enum(["plus", "dots", "none"])
    .default("plus")
    .meta({ label: "Markers", group: "Look" }),
  offsetX: z
    .number()
    .min(-0.5)
    .max(0.5)
    .multipleOf(0.01)
    .default(0)
    .meta({ label: "Offset X", group: "Look" }),
  offsetY: z
    .number()
    .min(-0.5)
    .max(0.5)
    .multipleOf(0.01)
    .default(0)
    .meta({ label: "Offset Y", group: "Look" }),
  color: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-3")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("chart-5")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("accent")
    .meta({ label: "Colour 4", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("chart-4")
    .meta({ label: "Colour 5", group: "Colour", control: "color-token" }),
  hueShift: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Hue shift", group: "Colour", unit: "deg" }),
  saturation: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Saturation", group: "Colour" }),
  range: z
    .enum(["full", "warm", "cool", "pearl"])
    .default("full")
    .meta({ label: "Range", group: "Colour" }),
  tileColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Tile colour", group: "Colour", control: "color-token" }),
  metalColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Metal colour", group: "Colour", control: "color-token" }),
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
  glitter: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Glitter", group: "Light" }),
  sheen: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Sheen", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth blur", group: "Light" }),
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
  turn: z
    .enum(["around", "tumble", "pointer", "none"])
    .default("around")
    .meta({ label: "Turn", group: "Movement" }),
  billow: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Billow", group: "Movement" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  flow: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Flow", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  tileTilt: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Tile tilt", group: "Pointer" }),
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
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  catchUp: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.1)
    .meta({ label: "Catch up", group: "Pointer", unit: "s" }),
  lean: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Lean", group: "Pointer" }),
  holdToGather: z.boolean().default(true).meta({ label: "Hold to gather", group: "Pointer" }),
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
