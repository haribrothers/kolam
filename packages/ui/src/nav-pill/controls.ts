// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  style: z.enum(["pill", "fill", "gooey"]).default("pill").meta({ label: "Style", group: "Look" }),
  surface: z
    .enum(["glass", "solid", "plain"])
    .default("glass")
    .meta({ label: "Surface", group: "Look" }),
  size: z
    .enum(["md", "sm", "lg"])
    .default("md")
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { md: "Medium", sm: "Small", lg: "Large" },
    }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Bounce", group: "Movement" }),
  drops: z
    .number()
    .min(0)
    .max(16)
    .multipleOf(1)
    .default(8)
    .meta({ label: "Drops", group: "Movement" }),
  collapse: z
    .enum(["auto", "never"])
    .default("auto")
    .meta({
      label: "Collapse",
      group: "Layout",
      optionLabels: { auto: "When it doesn't fit", never: "Never" },
    }),
});
