// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  message: z
    .string()
    .min(1)
    .max(60)
    .default("Theme deleted")
    .meta({ label: "Message", group: "Text" }),
  duration: z
    .number()
    .int()
    .min(3000)
    .max(15000)
    .multipleOf(1000)
    .default(5000)
    .meta({ label: "Undo for", group: "Countdown", unit: "ms" }),
  showSeconds: z
    .boolean()
    .default(false)
    .meta({ label: "Seconds in the ring", group: "Countdown" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Ring colour", group: "Look", control: "color-token" }),
});
