// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The word is the children.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  children: z.string().min(1).max(24).default("Kolam").meta({ label: "Text", group: "Text" }),
  layers: z
    .number()
    .min(2)
    .max(10)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Layers", group: "Depth" }),
  gap: z
    .number()
    .min(4)
    .max(40)
    .multipleOf(1)
    .default(20)
    .meta({ label: "Space between", group: "Depth" }),
  color: z
    .enum(["muted-foreground", ...colorTokens])
    .default("muted-foreground")
    .meta({ label: "Layer colour", group: "Depth", control: "color-token" }),
});
