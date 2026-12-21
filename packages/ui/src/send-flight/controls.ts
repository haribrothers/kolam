// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  label: z.string().min(1).max(30).default("Send").meta({ label: "Label", group: "Text" }),
  doneLabel: z.string().min(1).max(30).default("Sent").meta({ label: "Done label", group: "Text" }),
  retryLabel: z
    .string()
    .min(1)
    .max(30)
    .default("Retry")
    .meta({ label: "Retry label", group: "Text" }),
  flight: z
    .enum(["rise", "straight"])
    .default("rise")
    .meta({
      label: "Flight",
      group: "Feel",
      optionLabels: { rise: "Up and away", straight: "Straight on" },
    }),
  hold: z
    .number()
    .int()
    .min(0)
    .max(8000)
    .multipleOf(200)
    .default(2400)
    .meta({ label: "Done label stays", group: "Feel", unit: "ms" }),
});
