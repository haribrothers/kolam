// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  angle: number(5, 40, 1, 20).meta({ label: "Angle", group: "Tilt", unit: "°" }),
  turn: number(-45, 45, 1, 0).meta({ label: "Turn", group: "Tilt", unit: "°" }),
  leave: z.boolean().default(false).meta({ label: "Tilts as it leaves", group: "Tilt" }),
  scale: number(0.6, 1, 0.01, 1).meta({ label: "Starts at", group: "Look" }),
  fade: number(0, 1, 0.05, 0).meta({ label: "Fade", group: "Look" }),
  radius: number(0, 40, 1, 16).meta({ label: "Corners", group: "Look", unit: "px" }),
});
