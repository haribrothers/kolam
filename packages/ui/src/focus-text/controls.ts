// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  text: z
    .string()
    .min(1)
    .max(80)
    .default("Design with full attention")
    .meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  blur: z
    .number()
    .min(0)
    .max(6)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Blur", group: "Look", unit: "px" }),
  frame: z.boolean().default(false).meta({ label: "Brackets", group: "Look" }),
  frameColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Bracket colour", group: "Look", control: "color-token" }),
  loop: z.boolean().default(false).meta({ label: "Loop", group: "Movement" }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  trigger: z
    .enum(["in-view", "load"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Movement",
      optionLabels: { "in-view": "In view", load: "On load" },
    }),
});
