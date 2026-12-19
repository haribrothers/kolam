// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["refract", "burst", "mosaic", "shards"])
    .default("refract")
    .meta({ label: "Style", group: "Light" }),
  spread: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Spread", group: "Light" }),
  position: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.25)
    .meta({ label: "Position", group: "Light" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Softness", group: "Light" }),
  color: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-1")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  color4: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Fourth colour", group: "Colour", control: "color-token" }),
  color5: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Fifth colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
