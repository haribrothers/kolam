// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  origin: z.enum(["top", "bottom"]).default("top").meta({ label: "Origin", group: "Shape" }),
  angle: z
    .number()
    .int()
    .min(60)
    .max(120)
    .default(100)
    .meta({ label: "Angle", group: "Shape", unit: "°" }),
  bands: z.number().int().min(2).max(6).default(3).meta({ label: "Bands", group: "Shape" }),
  intensity: z
    .enum(["normal", "soft"])
    .default("normal")
    .meta({ label: "Intensity", group: "Colour" }),
  speed: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement", unit: "×" }),
  ...quietControls,
});
