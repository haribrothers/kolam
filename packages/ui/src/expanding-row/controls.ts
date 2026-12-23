// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  trigger: z.enum(["hover", "click"]).default("hover").meta({ label: "Opens on", group: "Panels" }),
  orientation: z
    .enum(["horizontal", "vertical"])
    .default("horizontal")
    .meta({ label: "Orientation", group: "Panels" }),
  expandTo: number(30, 80, 1, 52).meta({ label: "Expands to", group: "Panels", unit: "%" }),
  defaultOpen: number(0, 4, 1, 0).meta({ label: "Open at the start", group: "Panels" }),
  gap: number(0, 32, 1, 8).meta({ label: "Gap", group: "Look", unit: "px" }),
  radius: number(0, 40, 1, 16).meta({ label: "Corners", group: "Look", unit: "px" }),
  parallax: number(0, 1, 0.05, 0.5).meta({ label: "Parallax", group: "Look" }),
  labels: z.boolean().default(true).meta({ label: "Labels on slim panels", group: "Look" }),
  greyscale: z.boolean().default(false).meta({ label: "Greyscale", group: "Look" }),
});
