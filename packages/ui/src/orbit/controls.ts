// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  path: z
    .enum(["circle", "ellipse", "sikku", "lotus"])
    .default("circle")
    .meta({ label: "Path", group: "Path" }),
  rings: z.literal([1, 2]).default(1).meta({ label: "Rings", group: "Path" }),
  radius: number(100, 280, 5, 160).meta({ label: "Radius", group: "Path", unit: "px" }),
  tilt: number(-45, 45, 1, -8).meta({ label: "Tilt", group: "Path", unit: "°" }),
  depth: number(0, 1, 0.05, 0.6).meta({ label: "Depth", group: "Path" }),
  showPath: z.boolean().default(true).meta({ label: "Show the path", group: "Path" }),
  itemSize: number(44, 96, 2, 64).meta({ label: "Item size", group: "Items", unit: "px" }),
  itemShape: z
    .enum(["round", "square"])
    .default("round")
    .meta({ label: "Item shape", group: "Items" }),
  direction: z
    .enum(["clockwise", "anticlockwise"])
    .default("clockwise")
    .meta({ label: "Direction", group: "Movement" }),
  speed: number(0.25, 3, 0.05, 1).meta({ label: "Speed", group: "Movement", unit: "×" }),
  draggable: z.boolean().default(true).meta({ label: "Can be dragged", group: "Movement" }),
});
