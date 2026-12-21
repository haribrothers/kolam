// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. Custom colours go in `colors`, in
// code; the playground picks a theme palette.
import { z } from "zod";

export const controls = z.object({
  count: z.number().int().min(8).max(48).default(24).meta({ label: "Petals", group: "Burst" }),
  palette: z
    .enum(["festival", "marigold", "jasmine"])
    .default("festival")
    .meta({
      label: "Colours",
      group: "Colour",
      optionLabels: {
        festival: "Charts 1 to 5 and accent",
        marigold: "Marigold",
        jasmine: "Jasmine",
      },
    }),
  spread: z
    .number()
    .int()
    .min(90)
    .max(360)
    .multipleOf(10)
    .default(220)
    .meta({ label: "Spread", group: "Burst", unit: "°" }),
  power: z
    .number()
    .int()
    .min(40)
    .max(200)
    .multipleOf(10)
    .default(110)
    .meta({ label: "Power", group: "Burst", unit: "px" }),
});
