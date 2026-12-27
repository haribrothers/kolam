// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The text is the children.
import { z } from "zod";

export const controls = z.object({
  children: z
    .string()
    .min(1)
    .max(400)
    .default(
      "A design system is a promise between people who may never meet. Every colour, every corner and every pause was chosen once, with care, so that nobody has to choose it again in a hurry.",
    )
    .meta({ label: "Text", group: "Text" }),
  effect: z
    .enum(["brighten", "rise"])
    .default("brighten")
    .meta({ label: "Effect", group: "Movement" }),
  blur: z
    .number()
    .min(0)
    .max(8)
    .multipleOf(0.5)
    .default(0)
    .meta({ label: "Blur", group: "Movement", unit: "px" }),
  spread: z
    .number()
    .int()
    .min(1)
    .max(16)
    .default(4)
    .meta({ label: "Words at a time", group: "Movement" }),
});
