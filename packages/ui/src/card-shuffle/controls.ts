// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  interval: z
    .number()
    .min(2000)
    .max(10000)
    .multipleOf(500)
    .default(4000)
    .meta({ label: "Interval", group: "Movement", unit: "ms" }),
  spring: z
    .enum(["gentle", "snappy", "bouncy"])
    .default("gentle")
    .meta({ label: "Spring", group: "Movement" }),
  stepX: z
    .number()
    .min(0)
    .max(60)
    .multipleOf(2)
    .default(28)
    .meta({ label: "Step across", group: "Stack", unit: "px" }),
  stepY: z
    .number()
    .min(0)
    .max(40)
    .multipleOf(2)
    .default(20)
    .meta({ label: "Step up", group: "Stack", unit: "px" }),
  lean: z
    .number()
    .min(0)
    .max(12)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Lean", group: "Stack", unit: "°" }),
});
