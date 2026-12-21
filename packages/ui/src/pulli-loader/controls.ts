// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  layout: z
    .enum(["row", "grid"])
    .default("row")
    .meta({ label: "Layout", group: "Dots" }),
  dots: z.number().int().min(3).max(9).default(5).meta({ label: "Dots", group: "Dots" }),
  size: z
    .literal([40, 24, 64])
    .default(40)
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { 24: "24 px", 40: "40 px", 64: "64 px" },
    }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Look", control: "color-token" }),
  label: z.string().min(1).max(40).default("Loading").meta({ label: "Label", group: "Text" }),
});
