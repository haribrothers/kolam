// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  columns: z.number().int().min(5).max(31).default(15).meta({ label: "Columns" }),
  rows: z.number().int().min(3).max(21).default(9).meta({ label: "Rows" }),
  waveSpeed: z.enum(["slow", "normal", "fast"]).default("normal").meta({ label: "Wave speed" }),
  crest: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Crest colour", control: "color-token" }),
});
