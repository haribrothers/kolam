// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  duration: z
    .number()
    .min(0.6)
    .max(3)
    .multipleOf(0.1)
    .default(1.2)
    .meta({ label: "Hold for", group: "Feel", unit: "s" }),
  release: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Empty speed", group: "Feel" }),
  tone: z
    .enum(["primary", "danger"])
    .default("primary")
    .meta({ label: "Fill", group: "Look", optionLabels: { primary: "Primary", danger: "Danger" } }),
  children: z
    .string()
    .min(1)
    .max(40)
    .default("Hold to archive")
    .meta({ label: "Button text", group: "Text" }),
  doneLabel: z.string().max(40).default("").meta({ label: "Done label", group: "Text" }),
});
