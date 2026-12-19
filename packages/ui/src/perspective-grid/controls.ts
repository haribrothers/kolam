// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  sides: z.enum(["floor", "both"]).default("floor").meta({ label: "Sides", group: "Grid" }),
  size: z
    .number()
    .int()
    .min(30)
    .max(200)
    .multipleOf(2)
    .default(80)
    .meta({ label: "Cell size", group: "Grid", unit: "px" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.5)
    .default(1.5)
    .meta({ label: "Line width", group: "Grid", unit: "px" }),
  horizon: z
    .number()
    .int()
    .min(15)
    .max(80)
    .default(42)
    .meta({ label: "Horizon", group: "Grid", unit: "%" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Glow", group: "Light" }),
  scan: z.boolean().default(false).meta({ label: "Scan", group: "Light" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  glowColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0.2)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
