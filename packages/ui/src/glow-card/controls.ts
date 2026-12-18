// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  glowSize: z
    .number()
    .int()
    .min(30)
    .max(90)
    .default(60)
    .meta({ label: "Glow size", group: "Look", unit: "%" }),
  intensity: z.number().min(0.1).max(0.35).multipleOf(0.05).default(0.2).meta({
    label: "Intensity",
    group: "Look",
  }),
  glow: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Glow colour", group: "Colour", control: "color-token" }),
});
