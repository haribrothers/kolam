// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  group: z.boolean().default(false).meta({ label: "One light for all", group: "Light" }),
  shape: z.enum(["card", "svg"]).default("card").meta({ label: "Shape", group: "Light" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Light", control: "color-token" }),
  size: z
    .number()
    .min(80)
    .max(480)
    .multipleOf(20)
    .default(240)
    .meta({ label: "Reach", group: "Light", unit: "px" }),
  thickness: z
    .number()
    .min(1)
    .max(4)
    .multipleOf(0.5)
    .default(1.5)
    .meta({ label: "Thickness", group: "Light", unit: "px" }),
  pulse: z.boolean().default(true).meta({ label: "Pulse on click", group: "Movement" }),
});
