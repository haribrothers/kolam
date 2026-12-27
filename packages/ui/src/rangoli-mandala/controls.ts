// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  rings: z.number().int().min(2).max(8).default(4).meta({ label: "Rings", group: "Rangoli" }),
  petals: z
    .number()
    .int()
    .min(6)
    .max(24)
    .multipleOf(2)
    .default(12)
    .meta({ label: "Petals", group: "Rangoli" }),
  shape: z
    .enum(["lotus", "round", "leaf"])
    .default("lotus")
    .meta({ label: "Petal shape", group: "Rangoli" }),
  finish: z
    .enum(["powder", "lines"])
    .default("powder")
    .meta({
      label: "Finish",
      group: "Rangoli",
      optionLabels: { powder: "Filled", lines: "Lines only" },
    }),
  size: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.1)
    .default(1.3)
    .meta({ label: "Size", group: "Rangoli" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
