// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";

export const controls = z.object({
  text: z.string().min(1).max(60).default("Launch day").meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  trigger: z
    .enum(["in-view", "load", "click"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Movement",
      optionLabels: { "in-view": "In view", load: "On load", click: "Click" },
    }),
  bounce: z
    .number()
    .min(0)
    .max(0.8)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Bounce", group: "Movement" }),
  grab: z.boolean().default(false).meta({ label: "Can be thrown", group: "Grab" }),
  returnAfter: z
    .number()
    .min(0)
    .max(10)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Returns after", group: "Grab", unit: "s" }),
});
