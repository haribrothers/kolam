// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["lines", "pinched", "fibres", "twists"])
    .default("lines")
    .meta({ label: "Style", group: "Lines" }),
  count: z.number().int().min(6).max(60).default(28).meta({ label: "Count", group: "Lines" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(6)
    .multipleOf(0.25)
    .default(1.5)
    .meta({ label: "Line width", group: "Lines", unit: "px" }),
  bend: z.number().min(0).max(2).multipleOf(0.1).default(1).meta({ label: "Bend", group: "Lines" }),
  angle: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(5)
    .default(-15)
    .meta({ label: "Angle", group: "Lines", unit: "deg" }),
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
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Glow", group: "Colour" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  followPointer: z.boolean().default(false).meta({ label: "Follow the pointer", group: "Pointer" }),
  ...quietControls,
});
