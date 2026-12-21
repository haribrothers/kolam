// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  icon: z
    .enum(["heart", "bell", "star", "bookmark"])
    .default("heart")
    .meta({ label: "Icon", group: "Content" }),
  label: z.string().min(1).max(30).default("Like").meta({ label: "Label", group: "Content" }),
  showLabel: z.boolean().default(false).meta({ label: "Show the label", group: "Content" }),
  burst: z.boolean().default(true).meta({ label: "Burst of dots", group: "Feel" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Fill colour", group: "Look", control: "color-token" }),
  size: z
    .enum(["sm", "md", "lg"])
    .default("md")
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { sm: "16 px", md: "20 px", lg: "24 px" },
    }),
});
