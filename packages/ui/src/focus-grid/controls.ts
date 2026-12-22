// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  dimStyle: z
    .enum(["fade", "greyscale"])
    .default("fade")
    .meta({ label: "Others turn", group: "Focus" }),
  dim: z
    .number()
    .min(0.1)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Opacity left", group: "Focus" }),
  reveal: z
    .enum(["card", "pointer"])
    .default("card")
    .meta({ label: "Color stays", group: "Focus" }),
  revealSize: z
    .number()
    .min(80)
    .max(360)
    .multipleOf(10)
    .default(180)
    .meta({ label: "Circle", group: "Focus", unit: "px" }),
  columns: z
    .number()
    .min(1)
    .max(4)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Columns", group: "Layout" }),
});
