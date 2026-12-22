// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  shape: z.enum(["corner", "sticker"]).default("corner").meta({ label: "Shape", group: "Peel" }),
  corner: z.enum(["end", "start"]).default("end").meta({ label: "Corner", group: "Peel" }),
  size: z
    .number()
    .min(32)
    .max(160)
    .multipleOf(4)
    .default(64)
    .meta({ label: "Size", group: "Peel", unit: "px" }),
  curl: z
    .number()
    .min(90)
    .max(240)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Curl", group: "Peel", unit: "°" }),
  finish: z
    .enum(["gloss", "matte", "foil"])
    .default("gloss")
    .meta({ label: "Finish", group: "Sticker" }),
  grab: z.boolean().default(false).meta({ label: "Can be pulled off", group: "Sticker" }),
  width: z
    .number()
    .min(80)
    .max(320)
    .multipleOf(10)
    .default(200)
    .meta({ label: "Width", group: "Sticker", unit: "px" }),
});
