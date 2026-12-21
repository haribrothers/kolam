// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. Its options are the stage's sample.
import { z } from "zod";

export const controls = z.object({
  visible: z.number().int().min(3).max(9).default(5).meta({ label: "Rows shown", group: "Wheel" }),
  loop: z.boolean().default(false).meta({ label: "Loop round", group: "Wheel" }),
  highlight: z
    .enum(["band", "lines", "accent"])
    .default("band")
    .meta({
      label: "Chosen row",
      group: "Look",
      optionLabels: { band: "Band", lines: "Lines", accent: "Accent" },
    }),
  label: z.string().min(1).max(30).default("Choose").meta({ label: "Label", group: "Text" }),
});
