// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  follow: z
    .enum(["loop", "clock"])
    .default("loop")
    .meta({ label: "Follow", group: "Time", optionLabels: { loop: "A loop", clock: "The clock" } }),
  cycle: z
    .number()
    .int()
    .min(20)
    .max(300)
    .multipleOf(5)
    .default(60)
    .meta({ label: "Cycle", group: "Time", unit: "s" }),
  hills: z.boolean().default(true).meta({ label: "Hills", group: "Sky" }),
  clouds: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Clouds", group: "Sky" }),
  sunSize: z
    .number()
    .int()
    .min(20)
    .max(200)
    .multipleOf(5)
    .default(80)
    .meta({ label: "Sun size", group: "Sky", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Glow colour", group: "Colour", control: "color-token" }),
  sunColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Sun colour", group: "Colour", control: "color-token" }),
  duskColor: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Dusk colour", group: "Colour", control: "color-token" }),
  skyColor: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Sky colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
