// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["corridor", "spiral", "fall", "road"])
    .default("corridor")
    .meta({ label: "Style", group: "Corridor" }),
  density: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Density", group: "Corridor" }),
  thickness: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Thickness", group: "Corridor" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Glow", group: "Corridor" }),
  lean: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Lean", group: "Corridor" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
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
