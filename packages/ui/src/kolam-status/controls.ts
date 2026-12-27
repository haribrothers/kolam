// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  status: z
    .enum(["idle", "working", "done", "error"])
    .default("idle")
    .meta({ label: "Status", group: "State" }),
  label: z.string().max(40).default("").meta({ label: "Label", group: "State" }),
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
    .meta({ label: "Working colour", group: "Look", control: "color-token" }),
});
