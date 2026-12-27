// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z.enum(["blocks", "tiles"]).default("blocks").meta({ label: "Style", group: "Blocks" }),
  size: z
    .number()
    .int()
    .min(60)
    .max(240)
    .multipleOf(4)
    .default(104)
    .meta({ label: "Size", group: "Blocks", unit: "px" }),
  relief: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Relief", group: "Blocks" }),
  rise: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Rise", group: "Movement" }),
  followPointer: z.boolean().default(false).meta({ label: "Follow pointer", group: "Movement" }),
  speed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  color: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  mix: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Mix", group: "Colour" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
