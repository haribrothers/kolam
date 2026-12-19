// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  lines: z.number().int().min(8).max(60).default(24).meta({ label: "Lines", group: "Map" }),
  scale: z
    .number()
    .int()
    .min(100)
    .max(900)
    .multipleOf(20)
    .default(420)
    .meta({ label: "Hill size", group: "Map", unit: "px" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(3)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Map", unit: "px" }),
  color: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "High ground", group: "Colour", control: "color-token" }),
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
