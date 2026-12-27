// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["wave", "swirl", "screen", "currents"])
    .default("wave")
    .meta({ label: "Style", group: "Look" }),
  finish: z.enum(["none", "crt"]).default("none").meta({ label: "Finish", group: "Look" }),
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
  thickness: z
    .number()
    .min(0.2)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Thickness", group: "Look" }),
  core: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Core", group: "Look" }),
  bend1: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Bend", group: "Look" }),
  bend2: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Second bend", group: "Look" }),
  zoom: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Zoom", group: "Look" }),
  contrast: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Contrast", group: "Look" }),
  swirl: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Swirl", group: "Look" }),
  detail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Detail", group: "Look" }),
  pixelSize: z
    .number()
    .int()
    .min(1)
    .max(16)
    .multipleOf(1)
    .default(2)
    .meta({ label: "Pixel size", group: "Look", unit: "px" }),
  waveHeight: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave height", group: "Look" }),
  waveCount: z
    .number()
    .min(0.3)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave count", group: "Look" }),
  tones: z
    .number()
    .int()
    .min(2)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Tones", group: "Look" }),
  columns: z
    .number()
    .int()
    .min(24)
    .max(200)
    .multipleOf(4)
    .default(80)
    .meta({ label: "Columns", group: "Look" }),
  bend: z.number().min(0).max(2).multipleOf(0.05).default(1).meta({ label: "Bend", group: "Look" }),
  angle: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Angle", group: "Look", unit: "deg" }),
  offsetX: z
    .number()
    .min(-0.5)
    .max(0.5)
    .multipleOf(0.01)
    .default(0)
    .meta({ label: "Offset across", group: "Look" }),
  offsetY: z
    .number()
    .min(-0.5)
    .max(0.5)
    .multipleOf(0.01)
    .default(0)
    .meta({ label: "Offset down", group: "Look" }),
  color: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-3")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("chart-4")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 4", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 5", group: "Colour", control: "color-token" }),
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
    .default(0.6)
    .meta({ label: "Glow", group: "Light" }),
  lighting: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Lighting", group: "Light" }),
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
  afterglow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Afterglow", group: "Screen" }),
  roundScreen: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Round screen", group: "Screen" }),
  corners: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Corners", group: "Screen" }),
  screenLines: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Screen lines", group: "Screen" }),
  screenLineCount: z
    .number()
    .int()
    .min(40)
    .max(400)
    .multipleOf(10)
    .default(180)
    .meta({ label: "Screen line count", group: "Screen" }),
  screenPattern: z
    .enum(["stripes", "dots", "slots", "none"])
    .default("stripes")
    .meta({ label: "Screen pattern", group: "Screen" }),
  patternStrength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Pattern strength", group: "Screen" }),
  bloom: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Bloom", group: "Screen" }),
  bloomSize: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Bloom size", group: "Screen" }),
  fringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Fringe", group: "Screen" }),
  interference: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Interference", group: "Screen" }),
  vignette: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Vignette", group: "Screen" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  speed2: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(0.8)
    .meta({ label: "Second speed", group: "Movement" }),
  opposite: z.boolean().default(true).meta({ label: "Opposite", group: "Movement" }),
  turn: z
    .number()
    .min(-2)
    .max(2)
    .multipleOf(0.1)
    .default(0.5)
    .meta({ label: "Turn", group: "Movement" }),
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
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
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
