// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. Custom colours go in `colors`, in
// code; the playground picks a theme palette.
import { z } from "zod";

export const controls = z.object({
  rings: z.number().int().min(1).max(4).default(3).meta({ label: "Rings", group: "Shape" }),
  petals: z.number().int().min(6).max(12).default(8).meta({ label: "Petals", group: "Shape" }),
  dots: z.boolean().default(true).meta({ label: "Pulli dots", group: "Shape" }),
  size: z
    .enum(["md", "sm", "lg"])
    .default("md")
    .meta({
      label: "Size",
      group: "Shape",
      optionLabels: { sm: "Small, 52 px", md: "Medium, 84 px", lg: "Large, 124 px" },
    }),
  palette: z
    .enum(["festival", "marigold", "peacock", "chalk"])
    .default("festival")
    .meta({
      label: "Colours",
      group: "Colour",
      optionLabels: {
        festival: "Accent and charts 1 to 5",
        marigold: "Marigold",
        peacock: "Peacock",
        chalk: "Chalk",
      },
    }),
  twist: z
    .number()
    .int()
    .min(0)
    .max(45)
    .default(12)
    .meta({ label: "Twist", group: "Movement", unit: "°" }),
});
