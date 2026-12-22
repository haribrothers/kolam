// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  caption: z.enum(["slide", "fade"]).default("slide").meta({ label: "Caption", group: "Caption" }),
  shade: z
    .number()
    .min(0.4)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Shade", group: "Caption" }),
  spring: z
    .enum(["gentle", "snappy", "bouncy"])
    .default("gentle")
    .meta({ label: "Spring", group: "Movement" }),
  shift: z
    .number()
    .min(0)
    .max(40)
    .multipleOf(2)
    .default(12)
    .meta({ label: "Image gives way", group: "Movement", unit: "px" }),
});
