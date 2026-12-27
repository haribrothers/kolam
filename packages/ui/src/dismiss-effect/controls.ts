// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  style: z
    .enum(["shred", "crumple", "tear"])
    .default("shred")
    .meta({ label: "Style", group: "Exit" }),
  strips: z.number().int().min(4).max(16).default(8).meta({ label: "Strips", group: "Exit" }),
  collapse: z.boolean().default(true).meta({ label: "Close the gap", group: "Afterwards" }),
});
