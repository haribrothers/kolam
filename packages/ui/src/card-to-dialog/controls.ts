// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  size: z.enum(["md", "lg", "full"]).default("md").meta({ label: "Size", group: "Dialog" }),
  hint: z.boolean().default(true).meta({ label: "Plus sign on the card", group: "Card" }),
});
