// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  interval: z
    .number()
    .min(1)
    .max(8)
    .multipleOf(0.2)
    .default(2.4)
    .meta({ label: "Interval", group: "Movement", unit: "s" }),
  by: z.enum(["word", "letter"]).default("word").meta({ label: "Moves by", group: "Movement" }),
  stableWidth: z.boolean().default(false).meta({ label: "Steady width", group: "Layout" }),
});
