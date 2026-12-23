// The options the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the options in styles.ts.
import { z } from "zod";

export const controls = z.object({
  offset: z
    .number()
    .min(0)
    .max(320)
    .multipleOf(8)
    .default(64)
    .meta({ label: "Hides after", group: "Movement", unit: "px" }),
  exit: z
    .enum(["slide", "fade", "fold"])
    .default("slide")
    .meta({ label: "Leaves with", group: "Movement" }),
  speed: z
    .enum(["normal", "slow", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  edge: z.enum(["top", "bottom"]).default("top").meta({ label: "Edge", group: "Place" }),
});
