// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  layout: z.enum(["row", "scatter"]).default("row").meta({ label: "Layout", group: "Lamps" }),
  count: z.number().int().min(1).max(24).default(7).meta({ label: "Count", group: "Lamps" }),
  size: z
    .number()
    .int()
    .min(30)
    .max(160)
    .multipleOf(2)
    .default(72)
    .meta({ label: "Size", group: "Lamps", unit: "px" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Glow", group: "Flame" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Sway", group: "Flame" }),
  speed: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Flame" }),
  color: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Flame colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Flame edge", group: "Colour", control: "color-token" }),
  lampColor: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Lamp colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
