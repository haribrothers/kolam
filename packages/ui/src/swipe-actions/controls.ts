// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  threshold: z
    .number()
    .int()
    .min(40)
    .max(160)
    .multipleOf(4)
    .default(80)
    .meta({ label: "Threshold", group: "Feel", unit: "px" }),
  spring: z
    .enum(["snappy", "gentle", "bouncy"])
    .default("snappy")
    .meta({ label: "Spring", group: "Feel" }),
  pointers: z
    .enum(["touch", "any"])
    .default("touch")
    .meta({
      label: "Swiped by",
      group: "Feel",
      optionLabels: { touch: "Touch only", any: "Touch, mouse and pen" },
    }),
  moreLabel: z
    .string()
    .min(1)
    .max(60)
    .default("More actions")
    .meta({ label: "Menu label", group: "Text" }),
});
