// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  pattern: z
    .enum(["sikku", "lotus", "wave"])
    .default("sikku")
    .meta({ label: "Pattern", group: "Kolam" }),
  dots: z.boolean().default(true).meta({ label: "Pulli dots", group: "Kolam" }),
  material: z
    .enum(["rice", "brass", "glaze"])
    .default("rice")
    .meta({ label: "Material", group: "Ribbon", optionLabels: { rice: "Rice flour" } }),
  width: number(0.2, 1, 0.05, 0.5).meta({ label: "Width", group: "Ribbon" }),
  thickness: number(0.1, 1, 0.05, 0.3).meta({ label: "Thickness", group: "Ribbon" }),
  lift: number(0, 1, 0.05, 0.5).meta({ label: "Lift at a crossing", group: "Ribbon" }),
  lineColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Ribbon", group: "Colour", control: "color-token" }),
  dotColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Dots", group: "Colour", control: "color-token" }),
  light: z
    .enum(["studio", "dawn", "dusk", "lamp"])
    .default("studio")
    .meta({ label: "Light", group: "View", optionLabels: { lamp: "Oil lamps" } }),
  tilt: number(0, 80, 1, 35).meta({ label: "Lies back", group: "View", unit: "°" }),
  turn: z
    .enum(["slow", "sway", "still"])
    .default("slow")
    .meta({
      label: "Turns by itself",
      group: "Movement",
      optionLabels: { slow: "Slowly round", sway: "To and fro", still: "Not at all" },
    }),
  intro: z.boolean().default(true).meta({ label: "Draws on", group: "Movement" }),
});
