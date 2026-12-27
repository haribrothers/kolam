// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  style: z
    .enum(["beam", "electric", "star"])
    .default("beam")
    .meta({ label: "Style", group: "Light" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Light", control: "color-token" }),
  thickness: z
    .number()
    .min(1)
    .max(4)
    .multipleOf(0.5)
    .default(1.5)
    .meta({ label: "Thickness", group: "Light", unit: "px" }),
  tail: z
    .number()
    .min(0.1)
    .max(0.8)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Tail", group: "Light" }),
  sparks: z.boolean().default(true).meta({ label: "Sparks", group: "Light" }),
  lap: z
    .number()
    .min(2)
    .max(20)
    .multipleOf(0.5)
    .default(6)
    .meta({ label: "Lap", group: "Movement", unit: "s" }),
});
