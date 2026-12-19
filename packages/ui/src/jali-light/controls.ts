// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  pattern: z
    .enum(["star", "hexagon", "lattice"])
    .default("star")
    .meta({ label: "Pattern", group: "Screen" }),
  size: z
    .number()
    .int()
    .min(40)
    .max(220)
    .multipleOf(10)
    .default(110)
    .meta({ label: "Size", group: "Screen", unit: "px" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Softness", group: "Screen" }),
  slant: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Slant", group: "Screen" }),
  color: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  shadeColor: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Shade colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
