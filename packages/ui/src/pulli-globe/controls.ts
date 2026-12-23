// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  speed: z
    .enum(["slow", "normal", "still"])
    .default("slow")
    .meta({ label: "Turns", group: "Globe" }),
  tilt: number(-40, 40, 1, 12).meta({ label: "Tilt", group: "Globe", unit: "°" }),
  dotSize: number(1, 4, 0.5, 2).meta({ label: "Dot size", group: "Globe", unit: "px" }),
  landOnly: z.boolean().default(true).meta({ label: "Land only", group: "Globe" }),
  rim: number(0, 1, 0.05, 0.6).meta({ label: "Rim light", group: "Globe" }),
  farSide: number(0, 0.5, 0.05, 0.15).meta({ label: "Far side", group: "Globe" }),
  arcHeight: number(0.1, 0.8, 0.05, 0.35).meta({ label: "Arc height", group: "Arcs and points" }),
  arcSpeed: z
    .enum(["normal", "slow", "still"])
    .default("normal")
    .meta({ label: "Arc speed", group: "Arcs and points" }),
  pointShape: z
    .enum(["pulli", "ring", "lotus"])
    .default("pulli")
    .meta({ label: "Points", group: "Arcs and points" }),
  dotColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Dot colour", group: "Colour", control: "color-token" }),
  arcColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Arc colour", group: "Colour", control: "color-token" }),
});
