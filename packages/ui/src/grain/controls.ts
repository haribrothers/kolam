// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

const grainColors = ["muted-foreground", ...colorTokens] as const;

export const controls = z.object({
  opacity: z
    .number()
    .int()
    .min(2)
    .max(20)
    .default(6)
    .meta({ label: "Opacity", group: "Grain", unit: "%" }),
  size: z
    .number()
    .min(1)
    .max(3)
    .multipleOf(0.5)
    .default(1)
    .meta({ label: "Size", group: "Grain", unit: "px" }),
  color: z
    .enum(grainColors)
    .default("foreground")
    .meta({ label: "Colour", group: "Grain", control: "color-token" }),
  ...quietControls,
});
