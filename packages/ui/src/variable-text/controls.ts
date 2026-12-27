// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The text is the children.
import { z } from "zod";

export const controls = z.object({
  children: z
    .string()
    .min(1)
    .max(60)
    .default("Soft landing")
    .meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  fit: z.boolean().default(false).meta({ label: "Fill the width", group: "Text" }),
  mode: z
    .enum(["proximity", "pressure"])
    .default("proximity")
    .meta({ label: "Answers to", group: "Movement" }),
  follow: z
    .enum(["pointer", "scroll"])
    .default("pointer")
    .meta({ label: "Follows", group: "Movement" }),
  radius: z
    .number()
    .min(40)
    .max(300)
    .multipleOf(10)
    .default(120)
    .meta({ label: "Reach", group: "Movement", unit: "px" }),
});
