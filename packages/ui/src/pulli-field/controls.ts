// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

/** A resting dot's colours: the quiet neutrals first, then the theme colour tokens. */
const dotColors = ["faint-foreground", "muted-foreground", "border", ...colorTokens] as const;

export const controls = z.object({
  lens: z
    .enum(["none", "magnify", "pinch"])
    .default("none")
    .meta({ label: "Lens", group: "Shape" }),
  shape: z
    .enum(["pulli", "line", "slat", "square", "pixel", "glyph", "shapes"])
    .default("pulli")
    .meta({ label: "Shape", group: "Shape" }),
  columns: z.number().int().min(5).max(31).default(15).meta({ label: "Columns", group: "Shape" }),
  rows: z.number().int().min(3).max(21).default(9).meta({ label: "Rows", group: "Shape" }),
  dotSize: z
    .number()
    .int()
    .min(2)
    .max(12)
    .default(6)
    .meta({ label: "Dot size", group: "Shape", unit: "px" }),
  dotGap: z
    .number()
    .int()
    .min(8)
    .max(40)
    .default(14)
    .meta({ label: "Dot gap", group: "Shape", unit: "px" }),
  arrangement: z
    .enum(["grid", "hexagon", "spiral", "scatter"])
    .default("grid")
    .meta({ label: "Arrangement", group: "Shape" }),
  lensSize: z
    .number()
    .int()
    .min(80)
    .max(480)
    .multipleOf(10)
    .default(240)
    .meta({ label: "Lens size", group: "Lens", unit: "px" }),
  lensStrength: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Lens strength", group: "Lens" }),
  twist: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Twist", group: "Lens", unit: "°" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Glow", group: "Lens" }),
  glowSize: z
    .number()
    .min(0.3)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Glow size", group: "Lens" }),
  dotColor: z
    .enum(dotColors)
    .default("faint-foreground")
    .meta({ label: "Dot colour", group: "Colour", control: "color-token" }),
  crest: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Crest colour", group: "Colour", control: "color-token" }),
  color1: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour 1", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  glowColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Glow colour", group: "Colour", control: "color-token" }),
  colorAngle: z
    .number()
    .int()
    .min(0)
    .max(360)
    .multipleOf(15)
    .default(30)
    .meta({ label: "Colour angle", group: "Colour", unit: "°" }),
  restOpacity: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Rest opacity", group: "Colour" }),
  effect: z.enum(["wave", "stipple"]).default("wave").meta({ label: "Effect", group: "Movement" }),
  waveSpeed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Wave speed", group: "Movement" }),
  waveHeight: z
    .number()
    .int()
    .min(0)
    .max(24)
    .default(0)
    .meta({ label: "Wave height", group: "Movement", unit: "px" }),
  sparkle: z.boolean().default(false).meta({ label: "Sparkle", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  holdToZoom: z.boolean().default(true).meta({ label: "Hold to zoom", group: "Pointer" }),
  clickRipple: z.boolean().default(false).meta({ label: "Click ripple", group: "Pointer" }),
  ...quietControls,
});
