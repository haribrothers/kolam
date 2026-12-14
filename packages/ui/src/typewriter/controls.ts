// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";

export const controls = z.object({
  text: z
    .string()
    .min(1)
    .max(60)
    .default("Build it once. Theme it forever.")
    .meta({ label: "Text" }),
  speed: z.enum(["slow", "normal", "fast"]).default("normal").meta({ label: "Speed" }),
  caret: z.boolean().default(true).meta({ label: "Caret" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
});
