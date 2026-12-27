// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  count: z.number().int().min(4).max(40).default(12).meta({ label: "Streaks", group: "Shape" }),
  angle: z
    .number()
    .int()
    .min(10)
    .max(80)
    .default(30)
    .meta({ label: "Angle", group: "Shape", unit: "°" }),
  length: z
    .number()
    .int()
    .min(40)
    .max(320)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Length", group: "Shape", unit: "px" }),
  width: z
    .number()
    .int()
    .min(1)
    .max(4)
    .default(1)
    .meta({ label: "Width", group: "Shape", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  tailColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Tail colour", group: "Colour", control: "color-token" }),
  speed: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement", unit: "×" }),
  ...quietControls,
});
