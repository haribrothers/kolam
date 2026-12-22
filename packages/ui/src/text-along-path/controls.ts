// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  text: z
    .string()
    .min(1)
    .max(120)
    .default("One line around every dot · ")
    .meta({ label: "Text", group: "Text" }),
  repeat: z.boolean().default(false).meta({ label: "Fill the path", group: "Text" }),
  path: z.enum(["sikku", "lotus", "wave"]).default("sikku").meta({ label: "Path", group: "Path" }),
  band: z.boolean().default(false).meta({ label: "Band", group: "Path" }),
  bandColor: z
    .enum(["accent-subtle", ...colorTokens])
    .default("accent-subtle")
    .meta({ label: "Band colour", group: "Path", control: "color-token" }),
  loop: z.boolean().default(false).meta({ label: "Loop", group: "Movement" }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  draggable: z.boolean().default(false).meta({ label: "Can be dragged", group: "Movement" }),
});
