// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The label is what screen readers
// hear, so the playground lets it be set like any other prop.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  size: z
    .literal([24, 40, 64])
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
