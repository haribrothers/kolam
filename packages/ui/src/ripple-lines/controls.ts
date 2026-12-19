// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  mode: z.enum(["swell", "float"]).default("swell").meta({ label: "Mode", group: "Lines" }),
  direction: z
    .enum(["horizontal", "vertical"])
    .default("horizontal")
    .meta({ label: "Direction", group: "Lines" }),
  lines: z.number().int().min(6).max(90).default(42).meta({ label: "Lines", group: "Lines" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Lines", unit: "px" }),
  height: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Wave height", group: "Movement" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  color: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Last colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
