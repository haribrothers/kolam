// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  startWidth: number(20, 90, 1, 42).meta({ label: "Starts at", group: "Frame", unit: "%" }),
  startRadius: number(0, 64, 1, 24).meta({ label: "Corners at first", group: "Frame", unit: "px" }),
  endRadius: number(0, 64, 1, 0).meta({ label: "Corners at last", group: "Frame", unit: "px" }),
  ground: z
    .enum(["background", ...colorTokens])
    .default("background")
    .meta({ label: "Page colour", group: "Frame", control: "color-token" }),
  zoom: number(1, 2, 0.05, 1.35).meta({ label: "Zoom", group: "Frame" }),
  title: z.string().max(60).default("").meta({ label: "Title", group: "Title" }),
  titleMotion: z
    .enum(["part", "fade"])
    .default("part")
    .meta({ label: "Title goes by", group: "Title" }),
  scrim: number(0, 0.9, 0.05, 0.45).meta({ label: "Scrim", group: "Title" }),
  distance: number(0.5, 3, 0.1, 1.2).meta({ label: "Distance", group: "Scroll" }),
  hold: number(0, 1.5, 0.05, 0.35).meta({ label: "Hold", group: "Scroll" }),
});
