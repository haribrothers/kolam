// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  trail: z.boolean().default(false).meta({ label: "Trail", group: "Dial" }),
  ticks: z.boolean().default(true).meta({ label: "Marks", group: "Dial" }),
  step: z
    .number()
    .min(0.5)
    .max(10)
    .multipleOf(0.5)
    .default(1)
    .meta({ label: "Step", group: "Value" }),
  min: z.number().int().min(-100).max(0).default(0).meta({ label: "Lowest", group: "Value" }),
  max: z.number().int().min(1).max(200).default(100).meta({ label: "Highest", group: "Value" }),
  unit: z.string().max(6).default("").meta({ label: "Unit", group: "Value" }),
  label: z.string().min(1).max(30).default("Volume").meta({ label: "Label", group: "Text" }),
  size: z
    .enum(["sm", "md", "lg"])
    .default("md")
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { sm: "64 px", md: "96 px", lg: "128 px" },
    }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Trail colour", group: "Look", control: "color-token" }),
});
