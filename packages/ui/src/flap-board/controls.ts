// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  interval: z
    .number()
    .min(1.5)
    .max(10)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Interval", group: "Movement", unit: "s" }),
  turns: z
    .number()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(1)
    .meta({ label: "Flips to each letter", group: "Movement" }),
});
