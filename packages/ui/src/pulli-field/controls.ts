// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

/** A resting dot's colours: the quiet neutrals first, then the theme colour tokens. */
const dotColors = ["faint-foreground", "muted-foreground", "border", ...colorTokens] as const;

export const controls = z.object({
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
  dotColor: z
    .enum(dotColors)
    .default("faint-foreground")
    .meta({ label: "Dot colour", group: "Colour", control: "color-token" }),
  crest: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Crest colour", group: "Colour", control: "color-token" }),
  effect: z.enum(["wave", "stipple"]).default("wave").meta({ label: "Effect", group: "Movement" }),
  waveSpeed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Wave speed", group: "Movement" }),
  clickRipple: z.boolean().default(false).meta({ label: "Click ripple", group: "Pointer" }),
  ...quietControls,
});
