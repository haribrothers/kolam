// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  effect: z
    .enum(["fade", "slide", "wipe"])
    .default("fade")
    .meta({ label: "Change by", group: "Picture" }),
  side: z.enum(["end", "start"]).default("end").meta({ label: "Side", group: "Picture" }),
  aspect: z
    .enum(["portrait", "square", "landscape"])
    .default("portrait")
    .meta({ label: "Shape", group: "Picture" }),
  radius: z
    .number()
    .min(0)
    .max(200)
    .multipleOf(1)
    .default(16)
    .meta({ label: "Corners", group: "Picture", unit: "px" }),
  numbers: z.boolean().default(false).meta({ label: "Step numbers", group: "Steps" }),
});
