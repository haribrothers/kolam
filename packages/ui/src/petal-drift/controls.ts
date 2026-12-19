// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  petals: z
    .enum(["both", "marigold", "jasmine"])
    .default("both")
    .meta({ label: "Petals", group: "Petals" }),
  count: z
    .number()
    .int()
    .min(10)
    .max(200)
    .multipleOf(5)
    .default(60)
    .meta({ label: "Count", group: "Petals" }),
  size: z
    .number()
    .int()
    .min(10)
    .max(60)
    .multipleOf(2)
    .default(36)
    .meta({ label: "Size", group: "Petals", unit: "px" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Sway", group: "Movement" }),
  wind: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.1)
    .default(0.2)
    .meta({ label: "Wind", group: "Movement" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  color: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Marigold colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Marigold base", group: "Colour", control: "color-token" }),
  jasmineColor: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Jasmine shade", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.95)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
