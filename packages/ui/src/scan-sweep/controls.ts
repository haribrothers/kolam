// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z.enum(["round", "beam"]).default("round").meta({ label: "Style", group: "Scan" }),
  rings: z.number().int().min(0).max(8).default(4).meta({ label: "Rings", group: "Scan" }),
  trail: z
    .number()
    .min(0.05)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Trail", group: "Scan" }),
  size: z
    .number()
    .min(0.3)
    .max(1.5)
    .multipleOf(0.05)
    .default(1.1)
    .meta({ label: "Size", group: "Scan" }),
  pointSize: z
    .number()
    .min(1)
    .max(8)
    .multipleOf(0.5)
    .default(3.5)
    .meta({ label: "Point size", group: "Points", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Arm colour", group: "Colour", control: "color-token" }),
  pointColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Point colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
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
