// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  rate: z.number().int().min(1).max(10).default(3).meta({ label: "Rate", group: "Rain" }),
  spread: z
    .number()
    .int()
    .min(40)
    .max(320)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Spread", group: "Rain", unit: "px" }),
  rings: z.number().int().min(1).max(6).default(3).meta({ label: "Rings", group: "Rain" }),
  tilt: z
    .number()
    .min(0)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.55)
    .meta({ label: "Tilt", group: "Rain" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Line width", group: "Rain", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Ring colour", group: "Colour", control: "color-token" }),
  lightColor: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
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
