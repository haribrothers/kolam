// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  transition: z
    .enum(["melt", "wipe"])
    .default("melt")
    .meta({ label: "Transition", group: "Change" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Strength", group: "Change" }),
  scale: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.1)
    .default(1.5)
    .meta({ label: "Scale", group: "Change" }),
});
