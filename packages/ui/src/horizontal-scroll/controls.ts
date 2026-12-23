// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  gap: number(0, 96, 2, 24).meta({ label: "Gap", group: "Row", unit: "px" }),
  panelWidth: number(30, 100, 1, 68).meta({ label: "Panel width", group: "Row", unit: "%" }),
  recede: number(0, 0.4, 0.01, 0).meta({ label: "Recede at the sides", group: "Row" }),
  progress: z.boolean().default(true).meta({ label: "Progress line", group: "Row" }),
  pace: number(0.5, 3, 0.1, 1).meta({ label: "Scroll per step", group: "Scroll" }),
});
