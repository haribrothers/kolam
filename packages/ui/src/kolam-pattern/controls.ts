// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  name: z.enum(["lotus", "sikku", "wave"]).default("lotus").meta({ label: "Pattern" }),
  animate: z.boolean().default(false).meta({ label: "Animate" }),
  unfinished: z.boolean().default(false).meta({ label: "Unfinished" }),
  lineColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Line colour", control: "color-token" }),
});
