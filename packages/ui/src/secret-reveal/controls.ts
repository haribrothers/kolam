// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The key itself is the stage's.
import { z } from "zod";

export const controls = z.object({
  speed: z
    .number()
    .int()
    .min(150)
    .max(2000)
    .multipleOf(50)
    .default(600)
    .meta({ label: "Reveal time", group: "Reveal", unit: "ms" }),
  mask: z
    .enum(["•", "*", "·", "●"])
    .default("•")
    .meta({
      label: "Mask",
      group: "Look",
      optionLabels: { "•": "Bullet", "*": "Star", "·": "Dot", "●": "Disc" },
    }),
  label: z.string().min(1).max(30).default("API key").meta({ label: "Label", group: "Text" }),
});
