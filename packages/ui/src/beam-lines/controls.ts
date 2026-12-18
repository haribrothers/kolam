// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

/** A line's colours at rest: the quiet neutrals first, then the theme colour tokens. */
const lineColors = ["border", "faint-foreground", "muted-foreground", ...colorTokens] as const;

export const controls = z.object({
  style: z
    .enum(["shafts", "laser", "arcs"])
    .default("shafts")
    .meta({ label: "Style", group: "Shape" }),
  curve: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Curve", group: "Shape" }),
  width: z
    .number()
    .int()
    .min(1)
    .max(6)
    .default(2)
    .meta({ label: "Width", group: "Shape", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  lineColor: z
    .enum(lineColors)
    .default("border")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  speed: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement", unit: "×" }),
  reverse: z.boolean().default(false).meta({ label: "Reverse", group: "Movement" }),
  ...quietControls,
});
