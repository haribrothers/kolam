// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const share = (label: string, fallback: number, group: string) =>
  z.number().min(0).max(1).multipleOf(0.02).default(fallback).meta({ label, group });

export const controls = z.object({
  style: z.enum(["zoom", "glass"]).default("zoom").meta({ label: "Style", group: "Lens" }),
  glass: z.enum(["bead", "ring"]).default("bead").meta({ label: "Glass", group: "Lens" }),
  zoom: z
    .number()
    .min(1.5)
    .max(4)
    .multipleOf(0.1)
    .default(2)
    .meta({ label: "Zoom", group: "Lens", unit: "×" }),
  size: z
    .number()
    .min(80)
    .max(320)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Size", group: "Lens", unit: "px" }),
  bend: share("Bend", 0.8, "Rim"),
  fringe: share("Colour fringe", 0.4, "Rim"),
  softness: share("Softness", 0.18, "Rim"),
  tint: share("Tint", 0, "Glass"),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Tint colour", group: "Glass", control: "color-token" }),
  shadow: share("Shadow", 0.5, "Glass"),
  lag: share("Lag", 0.4, "Movement"),
});
