// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  mark: z
    .enum([
      "pulli",
      "slat",
      "square",
      "triangle",
      "diamond",
      "plus",
      "ring",
      "line",
      "shapes",
      "glyph",
    ])
    .default("pulli")
    .meta({ label: "Mark", group: "Marks", optionLabels: { shapes: "Mixed shapes" } }),
  cell: z
    .number()
    .int()
    .min(2)
    .max(40)
    .multipleOf(1)
    .default(10)
    .meta({ label: "Cell", group: "Marks", unit: "px" }),
  markSize: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Mark size", group: "Marks" }),
  markWidth: z
    .number()
    .min(0.2)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Mark width", group: "Marks" }),
  markHeight: z
    .number()
    .min(1)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Mark height", group: "Marks" }),
  roundness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.75)
    .meta({ label: "Roundness", group: "Marks" }),
  sizeVariety: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Size variety", group: "Marks" }),
  growth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Growth with light", group: "Marks" }),
  characters: z.string().max(24).default(".:-+*o%#@").meta({ label: "Characters", group: "Marks" }),
  surface: z
    .enum(["cloth", "sea", "pond", "cloud", "flat"])
    .default("cloth")
    .meta({ label: "Surface", group: "Surface", optionLabels: { flat: "Level wall" } }),
  scale: z
    .number()
    .min(0.25)
    .max(4)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Surface" }),
  height: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Height", group: "Surface" }),
  crest: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Crest colour", group: "Surface" }),
  detail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Detail", group: "Surface" }),
  density: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Density", group: "Surface" }),
  seed: z
    .number()
    .int()
    .min(0)
    .max(999)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Arrangement", group: "Surface" }),
  recede: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Recede", group: "View" }),
  tiltX: z
    .number()
    .int()
    .min(-60)
    .max(60)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt back", group: "View", unit: "deg" }),
  tiltY: z
    .number()
    .int()
    .min(-60)
    .max(60)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt sideways", group: "View", unit: "deg" }),
  haze: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Haze", group: "View" }),
  lightAngle: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Light angle", group: "Light", unit: "deg" }),
  shine: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Shine", group: "Light" }),
  contrast: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1.2)
    .meta({ label: "Contrast", group: "Light" }),
  brightness: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Brightness", group: "Light" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Glow", group: "Light" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Twinkle", group: "Light" }),
  shading: z
    .enum(["none", "dots", "lines", "crosshatch", "speckle"])
    .default("none")
    .meta({ label: "Shading", group: "Light" }),
  tones: z
    .number()
    .int()
    .min(2)
    .max(16)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Tones", group: "Light" }),
  color1: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Crest and pointer", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["none", ...colorTokens])
    .default("none")
    .meta({
      label: "Shade",
      group: "Colour",
      control: "color-token",
      optionLabels: { none: "Off" },
    }),
  color4: z
    .enum(["none", ...colorTokens])
    .default("none")
    .meta({
      label: "Patches",
      group: "Colour",
      control: "color-token",
      optionLabels: { none: "Off" },
    }),
  ground: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Ground", group: "Colour", control: "color-token" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Colour" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Grain", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  direction: z
    .number()
    .int()
    .min(0)
    .max(360)
    .multipleOf(5)
    .default(20)
    .meta({ label: "Direction", group: "Movement", unit: "deg" }),
  drift: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Drift", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  pointerEffect: z
    .enum(["stir", "light", "swell", "clear", "none"])
    .default("stir")
    .meta({ label: "Pointer effect", group: "Pointer" }),
  pointerSize: z
    .number()
    .int()
    .min(10)
    .max(400)
    .multipleOf(5)
    .default(60)
    .meta({ label: "Pointer size", group: "Pointer", unit: "px" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Pull", group: "Pointer" }),
  trail: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(1.2)
    .meta({ label: "Trail", group: "Pointer", unit: "s" }),
  swirl: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Swirl", group: "Pointer" }),
  lean: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Lean", group: "Pointer" }),
  clickRing: z.boolean().default(true).meta({ label: "Click ring", group: "Rings" }),
  ringSpeed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Ring speed", group: "Rings" }),
  ringWidth: z
    .number()
    .min(0.2)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Ring width", group: "Rings" }),
  ringStrength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Ring strength", group: "Rings" }),
  autoRing: z
    .number()
    .min(0)
    .max(20)
    .multipleOf(0.5)
    .default(0)
    .meta({ label: "Ring by itself every", group: "Rings", unit: "s" }),
  cutout: z.string().max(24).default("").meta({ label: "Cut-out word", group: "Word" }),
  cutoutSize: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Word size", group: "Word" }),
  fade: z
    .enum(["edges", "center", "top", "bottom", "none"])
    .default("edges")
    .meta({ label: "Fade", group: "Entrance", optionLabels: { center: "Centre" } }),
  fadeSize: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Fade size", group: "Entrance" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  entranceTime: z
    .number()
    .min(0.2)
    .max(6)
    .multipleOf(0.1)
    .default(1.5)
    .meta({ label: "Entrance time", group: "Entrance", unit: "s" }),
  ...quietControls,
});
