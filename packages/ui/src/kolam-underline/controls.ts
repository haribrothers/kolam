// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The word is the children.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  children: z.string().min(1).max(40).default("yours").meta({ label: "Text", group: "Text" }),
  variant: z
    .enum(["underline", "circle"])
    .default("underline")
    .meta({ label: "Variant", group: "Line" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Line", control: "color-token" }),
  thickness: z
    .number()
    .min(1)
    .max(5)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Thickness", group: "Line", unit: "px" }),
  dots: z.boolean().default(true).meta({ label: "Dots", group: "Line" }),
  trigger: z
    .enum(["in-view", "load"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Movement",
      optionLabels: { "in-view": "In view", load: "On load" },
    }),
});
