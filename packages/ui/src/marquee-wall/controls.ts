// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  mode: z.enum(["drift", "fly"]).default("drift").meta({ label: "Mode", group: "Movement" }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  variance: number(0, 1, 0.05, 0.45).meta({ label: "Variance", group: "Movement" }),
  followPointer: z
    .boolean()
    .default(false)
    .meta({ label: "Leans toward the pointer", group: "Movement" }),
  columns: number(3, 8, 1, 5).meta({ label: "Columns", group: "Wall" }),
  gap: number(0, 60, 2, 18).meta({ label: "Gap", group: "Wall", unit: "px" }),
  radius: number(0, 32, 1, 14).meta({ label: "Corners", group: "Wall", unit: "px" }),
  tilt: number(-60, 60, 1, 16).meta({ label: "Tilt back", group: "Lean", unit: "°" }),
  turn: number(-60, 60, 1, -14).meta({ label: "Turn", group: "Lean", unit: "°" }),
  roll: number(-45, 45, 1, 0).meta({ label: "Roll", group: "Lean", unit: "°" }),
  lift: number(0, 160, 4, 64).meta({ label: "Lift", group: "Look", unit: "px" }),
  dim: number(0, 0.9, 0.05, 0.35).meta({ label: "Dim the others", group: "Look" }),
  edgeFade: number(0, 1, 0.05, 0.6).meta({ label: "Edge fade", group: "Look" }),
  greyscale: z.boolean().default(false).meta({ label: "Greyscale", group: "Look" }),
});
