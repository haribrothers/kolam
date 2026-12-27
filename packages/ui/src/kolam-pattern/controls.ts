// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  name: z
    .enum(["lotus", "sikku", "wave"])
    .default("lotus")
    .meta({ label: "Pattern", group: "Look" }),
  unfinished: z.boolean().default(false).meta({ label: "Unfinished", group: "Look" }),
  lineColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  animate: z.boolean().default(false).meta({ label: "Animate", group: "Movement" }),
});
