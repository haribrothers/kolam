// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  pattern: z
    .enum(["rosette", "star", "border"])
    .default("rosette")
    .meta({ label: "Pattern", group: "Floor" }),
  size: z
    .number()
    .int()
    .min(40)
    .max(220)
    .multipleOf(4)
    .default(104)
    .meta({ label: "Tile size", group: "Floor", unit: "px" }),
  grout: z
    .number()
    .int()
    .min(0)
    .max(8)
    .default(2)
    .meta({ label: "Grout", group: "Floor", unit: "px" }),
  corner: z.enum(["start", "end"]).default("start").meta({ label: "First corner", group: "Floor" }),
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
    .default("chart-2")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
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
