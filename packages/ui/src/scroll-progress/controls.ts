// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, start: number) =>
  z.number().min(least).max(most).multipleOf(1).default(start);

export const controls = z.object({
  position: z.enum(["top", "bottom"]).default("top").meta({ label: "Position", group: "Line" }),
  thickness: number(1, 16, 3).meta({ label: "Thickness", group: "Line", unit: "px" }),
  ends: z.enum(["square", "round"]).default("square").meta({ label: "Ends", group: "Line" }),
  marks: number(0, 16, 0).meta({ label: "Pulli dots", group: "Line" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  track: z.boolean().default(false).meta({ label: "Show the way ahead", group: "Colour" }),
});
