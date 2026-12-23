// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const range = (
  label: string,
  [least, most, step]: readonly [number, number, number],
  fallback: number,
  group: string,
  unit?: string,
) =>
  z
    .number()
    .min(least)
    .max(most)
    .multipleOf(step)
    .default(fallback)
    .meta({ label, group, ...(unit ? { unit } : {}) });

export const controls = z.object({
  orientation: z
    .enum(["horizontal", "vertical"])
    .default("horizontal")
    .meta({ label: "Orientation", group: "Bar" }),
  itemSize: range("Icon size", [32, 72, 2], 48, "Bar", "px"),
  gap: range("Gap", [0, 24, 1], 10, "Bar", "px"),
  labels: z.boolean().default(true).meta({ label: "Labels", group: "Bar" }),
  magnify: range("Magnify", [1.2, 2, 0.05], 1.6, "Movement", "×"),
  reach: range("Reach", [60, 400, 10], 200, "Movement", "px"),
  bounce: range("Bounce", [0, 1, 0.05], 0.3, "Movement"),
  launch: z.boolean().default(true).meta({ label: "Hop when started", group: "Movement" }),
  shift: range("Shift", [0, 60, 2], 24, "Text list", "px"),
  showIndex: z.boolean().default(false).meta({ label: "Numbers", group: "Text list" }),
});
