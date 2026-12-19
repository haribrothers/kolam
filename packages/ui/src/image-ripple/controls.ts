// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  target: z.enum(["image", "text"]).default("image").meta({ label: "Target", group: "Content" }),
  text: z.string().max(40).default("Monsoon").meta({ label: "Text", group: "Content" }),
  style: z
    .enum(["ripple", "grid", "turbulence"])
    .default("ripple")
    .meta({ label: "Style", group: "Ripple" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Strength", group: "Ripple" }),
  size: z
    .number()
    .int()
    .min(40)
    .max(400)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Size", group: "Ripple", unit: "px" }),
});
