// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  stars: z
    .number()
    .int()
    .min(40)
    .max(400)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Stars", group: "Sky" }),
  starSize: z
    .number()
    .min(0.5)
    .max(3)
    .multipleOf(0.1)
    .default(1.7)
    .meta({ label: "Star size", group: "Sky", unit: "px" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Twinkle", group: "Sky" }),
  figureEvery: z
    .number()
    .int()
    .min(3)
    .max(20)
    .default(6)
    .meta({ label: "Figure every", group: "Kolam", unit: "s" }),
  figureSize: z
    .number()
    .int()
    .min(60)
    .max(320)
    .multipleOf(10)
    .default(170)
    .meta({ label: "Figure size", group: "Kolam", unit: "px" }),
  seed: z.number().int().min(1).max(999).default(27).meta({ label: "Seed", group: "Kolam" }),
  starColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Star colour", group: "Colour", control: "color-token" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Kolam colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
