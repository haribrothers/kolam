// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  style: z.enum(["fan", "float"]).default("fan").meta({ label: "Papers", group: "Papers" }),
  spread: z
    .number()
    .min(16)
    .max(80)
    .multipleOf(2)
    .default(48)
    .meta({ label: "Spread", group: "Papers", unit: "°" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Folder", control: "color-token" }),
  spring: z
    .enum(["gentle", "snappy", "bouncy"])
    .default("bouncy")
    .meta({ label: "Spring", group: "Movement" }),
});
