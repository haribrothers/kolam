// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";

export const controls = z.object({
  text: z
    .string()
    .min(1)
    .max(120)
    .default("Ship your design system")
    .meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  by: z
    .enum(["word", "letter", "line"])
    .default("word")
    .meta({ label: "Split by", group: "Entrance" }),
  effect: z
    .enum(["rise", "blur", "fold", "echo"])
    .default("rise")
    .meta({ label: "Effect", group: "Entrance" }),
  trigger: z
    .enum(["in-view", "load"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Entrance",
      optionLabels: { "in-view": "In view", load: "On load" },
    }),
  order: z
    .enum(["start", "end", "centre"])
    .default("start")
    .meta({
      label: "Order",
      group: "Movement",
      optionLabels: { start: "From start", end: "From end", centre: "From centre" },
    }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
});
