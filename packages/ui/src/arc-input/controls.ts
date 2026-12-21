// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  curve: z
    .number()
    .min(0)
    .max(0.3)
    .multipleOf(0.01)
    .default(0.15)
    .meta({ label: "Curve", group: "Arc" }),
  bend: z
    .enum(["arch", "smile"])
    .default("arch")
    .meta({ label: "Bend", group: "Arc", optionLabels: { arch: "Arch", smile: "Smile" } }),
  label: z.string().min(1).max(30).default("Your name").meta({ label: "Label", group: "Text" }),
});
