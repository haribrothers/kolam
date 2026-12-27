// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  style: z
    .enum(["trace", "glow", "spark", "liquid", "jelly", "blur"])
    .default("trace")
    .meta({ label: "Style", group: "Logo" }),
  text: z.string().max(24).default("").meta({ label: "Words instead", group: "Logo" }),
  intro: z.boolean().default(true).meta({ label: "Draws itself on", group: "Logo" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Strength", group: "Light" }),
  radius: z
    .number()
    .min(20)
    .max(240)
    .multipleOf(10)
    .default(100)
    .meta({ label: "Radius", group: "Light", unit: "px" }),
  speed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Light", unit: "×" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
});
