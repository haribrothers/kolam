// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `label` names the marquee for
// screen readers, so it is never a control.
import { z } from "zod";

export const controls = z.object({
  speed: z.enum(["slow", "normal", "fast"]).default("normal").meta({ label: "Speed" }),
  reverse: z.boolean().default(false).meta({ label: "Reverse" }),
  gap: z
    .enum(["sm", "md", "lg"])
    .default("md")
    .meta({ label: "Gap", optionLabels: { sm: "Small", md: "Medium", lg: "Large" } }),
  edges: z.enum(["none", "fade", "blur", "glass"]).default("none").meta({ label: "Edges" }),
  scrollBoost: z.boolean().default(false).meta({ label: "Scroll boost" }),
});
