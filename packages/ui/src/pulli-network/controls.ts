// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  count: z
    .number()
    .int()
    .min(20)
    .max(200)
    .multipleOf(10)
    .default(80)
    .meta({ label: "Dots", group: "Network" }),
  reach: z
    .number()
    .int()
    .min(60)
    .max(260)
    .multipleOf(10)
    .default(180)
    .meta({ label: "Reach", group: "Network", unit: "px" }),
  curve: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Curve", group: "Network" }),
  dotSize: z
    .number()
    .min(1)
    .max(8)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Dot size", group: "Network", unit: "px" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Line width", group: "Network", unit: "px" }),
  pointer: z
    .enum(["gather", "none"])
    .default("gather")
    .meta({ label: "Pointer", group: "Movement" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  dotColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Dot colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
