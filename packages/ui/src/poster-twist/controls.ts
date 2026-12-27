// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (
  fallback: number,
  min: number,
  max: number,
  step: number,
  label: string,
  group: string,
  unit?: string,
) =>
  z
    .number()
    .min(min)
    .max(max)
    .multipleOf(step)
    .default(fallback)
    .meta(unit ? { label, group, unit } : { label, group });

export const controls = z.object({
  twist: number(0.6, 0, 1, 0.05, "Twist", "Twist"),
  turn: number(180, 0, 360, 10, "Turn", "Twist", "°"),
  axis: z
    .enum(["upright", "level", "slanted"])
    .default("upright")
    .meta({ label: "Axis", group: "Twist" }),
  perspective: number(1200, 300, 4000, 100, "Perspective", "Twist", "px"),
  lean: number(0, 0, 2, 0.1, "Lean", "Twist"),
  shading: number(0.5, 0, 1, 0.05, "Shading", "Twist"),
  fade: number(0, 0, 1, 0.05, "Fade", "Twist"),
  width: number(320, 120, 800, 10, "Width", "Posters", "px"),
  height: number(400, 120, 1000, 10, "Height", "Posters", "px"),
  gap: number(24, 0, 120, 4, "Gap", "Posters", "px"),
  radius: number(0, 0, 64, 2, "Corners", "Posters", "px"),
  columns: number(1, 1, 4, 1, "Columns", "Posters"),
  columnGap: number(40, 0, 200, 4, "Column gap", "Posters", "px"),
  alternate: z.boolean().default(true).meta({ label: "Alternate", group: "Posters" }),
  glide: number(0.5, 0, 1, 0.05, "Glide", "Movement"),
  speed: number(0, 0, 4, 0.1, "Speed", "Movement"),
  drag: z.boolean().default(true).meta({ label: "Drag", group: "Movement" }),
  pageScroll: number(1, 0, 3, 0.1, "Page scroll", "Movement"),
});
