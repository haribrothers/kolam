// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  motif: z
    .enum(["paisley", "buta", "lotus"])
    .default("paisley")
    .meta({ label: "Motif", group: "Print" }),
  size: z
    .number()
    .int()
    .min(36)
    .max(180)
    .multipleOf(4)
    .default(84)
    .meta({ label: "Size", group: "Print", unit: "px" }),
  gap: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Gap", group: "Print" }),
  wear: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Wear", group: "Print" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Ink colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second ink", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
