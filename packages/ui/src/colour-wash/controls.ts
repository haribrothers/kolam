// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z.enum(["pools", "blinds"]).default("pools").meta({ label: "Style", group: "Shape" }),
  slats: z.number().int().min(6).max(40).default(16).meta({ label: "Slats", group: "Shape" }),
  blend: z.enum(["soft", "gooey"]).default("soft").meta({ label: "Blend", group: "Shape" }),
  grain: z.boolean().default(false).meta({ label: "Film grain", group: "Shape" }),
  color1: z
    .enum(colorTokens)
    .default("chart-1")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.55)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement", unit: "×" }),
  ...quietControls,
});
