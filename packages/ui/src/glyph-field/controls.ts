// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["calm", "terminal", "gradient", "neon"])
    .default("calm")
    .meta({ label: "Style", group: "Field" }),
  effect: z.enum(["none", "glitch"]).default("none").meta({ label: "Effect", group: "Field" }),
  size: z
    .number()
    .int()
    .min(10)
    .max(32)
    .default(14)
    .meta({ label: "Glyph size", group: "Field", unit: "px" }),
  text: z.string().max(12).default("").meta({ label: "Word", group: "Word" }),
  textPlace: z
    .enum(["bottom", "center", "top"])
    .default("bottom")
    .meta({ label: "Word place", group: "Word" }),
  textColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Word colour", group: "Word", control: "color-token" }),
  color: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Glyph colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-3")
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
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
