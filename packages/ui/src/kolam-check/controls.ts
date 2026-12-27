// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The label is what screen readers
// hear when the check is drawn, so the playground lets it be set like any other prop.
import { z } from "zod";

export const controls = z.object({
  size: z
    .literal([24, 40, 64])
    .default(40)
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { 24: "24 px", 40: "40 px", 64: "64 px" },
    }),
  label: z.string().min(1).max(40).default("Done").meta({ label: "Label", group: "Text" }),
});
