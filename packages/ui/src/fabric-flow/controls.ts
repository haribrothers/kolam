// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["sheen", "satin", "sliced", "veil", "bends", "iridescent"])
    .default("sheen")
    .meta({ label: "Style", group: "Cloth" }),
  scale: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Scale", group: "Cloth" }),
  angle: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(5)
    .default(25)
    .meta({ label: "Angle", group: "Cloth", unit: "deg" }),
  depth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Depth", group: "Cloth" }),
  shine: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Shine", group: "Cloth" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
