// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  axis: z
    .enum(["y", "x"])
    .default("y")
    .meta({
      label: "Turns",
      group: "Turn",
      optionLabels: { y: "Side to side", x: "Top to bottom" },
    }),
  drag: z.boolean().default(true).meta({ label: "Drag to turn", group: "Turn" }),
  rise: z
    .number()
    .min(0)
    .max(160)
    .multipleOf(8)
    .default(48)
    .meta({ label: "Rise", group: "Depth", unit: "px" }),
  shade: z
    .number()
    .min(0)
    .max(0.6)
    .multipleOf(0.05)
    .default(0.25)
    .meta({ label: "Shading", group: "Depth" }),
});
