// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, start: number) =>
  z.number().min(least).max(most).multipleOf(1).default(start);

export const controls = z.object({
  columns: number(2, 5, 3).meta({ label: "Columns", group: "Grid" }),
  gap: number(0, 40, 12).meta({ label: "Gap", group: "Grid", unit: "px" }),
  radius: number(0, 40, 12).meta({ label: "Corners", group: "Grid", unit: "px" }),
  enterFrom: z
    .enum(["below", "above", "sides", "centre", "random"])
    .default("below")
    .meta({ label: "Enter from", group: "Motion" }),
  hover: z
    .enum(["zoom", "lift", "dim-others", "none"])
    .default("zoom")
    .meta({ label: "Hover", group: "Motion" }),
  captions: z
    .enum(["hover", "always", "none"])
    .default("hover")
    .meta({ label: "Captions", group: "Content" }),
  openOnClick: z.boolean().default(true).meta({ label: "Open on click", group: "Content" }),
});
