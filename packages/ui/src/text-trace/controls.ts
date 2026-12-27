// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";

export const controls = z.object({
  text: z.string().min(1).max(60).default("Drawn by hand").meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  line: z.enum(["solid", "dashed"]).default("solid").meta({ label: "Line", group: "Outline" }),
  thickness: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.5)
    .default(1.5)
    .meta({ label: "Thickness", group: "Outline", unit: "px" }),
  fill: z.boolean().default(true).meta({ label: "Fills in", group: "Outline" }),
  trigger: z
    .enum(["in-view", "load", "hover"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Movement",
      optionLabels: { "in-view": "In view", load: "On load", hover: "Hover" },
    }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
});
