// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";

export const controls = z.object({
  text: z
    .string()
    .min(1)
    .max(80)
    .default("Made with Kolam · Made with care · ")
    .meta({ label: "Text", group: "Text" }),
  direction: z
    .enum(["clockwise", "anticlockwise"])
    .default("clockwise")
    .meta({ label: "Direction", group: "Movement" }),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
});
