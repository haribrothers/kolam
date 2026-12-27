// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `label` names the marquee for
// screen readers, so it is never a control.
import { z } from "zod";

export const controls = z.object({
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  reverse: z.boolean().default(false).meta({ label: "Reverse", group: "Movement" }),
  scrollBoost: z.boolean().default(false).meta({ label: "Scroll boost", group: "Movement" }),
  gap: z
    .enum(["sm", "md", "lg"])
    .default("md")
    .meta({
      label: "Gap",
      group: "Look",
      optionLabels: { sm: "Small", md: "Medium", lg: "Large" },
    }),
  edges: z
    .enum(["none", "fade", "blur", "glass"])
    .default("none")
    .meta({ label: "Edges", group: "Look" }),
});
