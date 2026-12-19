// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  cell: z
    .enum(["square", "dot", "line", "shape"])
    .default("square")
    .meta({ label: "Cell", group: "Grid" }),
  size: z
    .number()
    .int()
    .min(20)
    .max(120)
    .multipleOf(2)
    .default(44)
    .meta({ label: "Cell size", group: "Grid", unit: "px" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(3)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Grid", unit: "px" }),
  effect: z
    .enum(["light", "ripple", "turn"])
    .default("light")
    .meta({ label: "Effect", group: "Pointer" }),
  reach: z
    .number()
    .int()
    .min(20)
    .max(400)
    .multipleOf(10)
    .default(130)
    .meta({ label: "Reach", group: "Pointer", unit: "px" }),
  wander: z.boolean().default(true).meta({ label: "Wander", group: "Pointer" }),
  color: z
    .enum(["accent-subtle", ...colorTokens])
    .default("accent-subtle")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  edgeColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Edge colour", group: "Colour", control: "color-token" }),
  lineColor: z
    .enum(["faint-foreground", "border", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
