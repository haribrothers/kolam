// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  mode: z.enum(["gallery", "menu"]).default("gallery").meta({ label: "Mode", group: "Sphere" }),
  columns: number(16, 48, 1, 32).meta({ label: "Columns", group: "Sphere" }),
  fit: number(0.5, 1.4, 0.05, 0.9).meta({ label: "Size", group: "Sphere", unit: "×" }),
  intro: z
    .enum(["gather", "spin", "none"])
    .default("gather")
    .meta({ label: "Entrance", group: "Sphere" }),
  tileRadius: number(0, 50, 1, 30).meta({ label: "Corners", group: "Tiles", unit: "%" }),
  gap: number(0, 0.6, 0.02, 0.2).meta({ label: "Gap", group: "Tiles" }),
  mono: z.boolean().default(false).meta({ label: "Black and white", group: "Tiles" }),
  dim: number(0, 1, 0.05, 0.6).meta({ label: "Dim the others", group: "Tiles" }),
  pitchLimit: number(0, 40, 1, 8).meta({ label: "Up and down", group: "Movement", unit: "°" }),
  dragSpeed: number(0.5, 2, 0.1, 1).meta({ label: "Drag speed", group: "Movement", unit: "×" }),
  inertia: number(0, 1, 0.05, 0.7).meta({ label: "Inertia", group: "Movement" }),
  pullBack: number(0, 2, 0.1, 0.8).meta({ label: "Pull back", group: "Movement" }),
  stretch: number(0, 1, 0.05, 0.4).meta({ label: "Stretch", group: "Movement" }),
  autoplay: number(0, 10, 0.5, 0).meta({ label: "Autoplay", group: "Movement", unit: "s" }),
  edgeFade: number(0, 0.6, 0.05, 0.3).meta({ label: "Edge fade", group: "Edges" }),
  fadeColor: z
    .enum(["background", "media-ground", ...colorTokens])
    .default("background")
    .meta({ label: "Fade colour", group: "Edges", control: "color-token" }),
});
