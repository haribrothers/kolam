// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const share = (start: number) => z.number().min(0).max(1).multipleOf(0.05).default(start);

export const controls = z.object({
  event: z.string().max(40).default("").meta({ label: "Event", group: "Badge" }),
  photo: z.string().max(200).default("").meta({ label: "Photo address", group: "Badge" }),
  back: z.string().max(60).default("").meta({ label: "Words on the back", group: "Badge" }),
  finish: z
    .enum(["gloss", "matt", "foil", "brushed"])
    .default("gloss")
    .meta({ label: "Finish", group: "Badge" }),
  orientation: z
    .enum(["portrait", "landscape"])
    .default("portrait")
    .meta({ label: "Shape", group: "Badge" }),
  badgeRadius: share(0.25).meta({ label: "Corners", group: "Badge" }),
  size: z
    .number()
    .min(0.3)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.65)
    .meta({ label: "Size", group: "Badge" }),
  strap: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Strap", control: "color-token" }),
  strapText: z.string().max(24).default("").meta({ label: "Words", group: "Strap" }),
  strapWidth: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.1)
    .default(0.8)
    .meta({ label: "Width", group: "Strap" }),
  strapLength: share(0.45).meta({ label: "Length", group: "Strap" }),
  stretch: share(0.4).meta({ label: "Stretch", group: "Strap" }),
  metal: z
    .enum(["silver", "graphite", "brass"])
    .default("silver")
    .meta({ label: "Metal", group: "Strap" }),
  swing: share(0.5).meta({ label: "Swing", group: "Movement" }),
  gravity: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Gravity", group: "Movement" }),
  damping: share(0.4).meta({ label: "Damping", group: "Movement" }),
  breeze: share(0.3).meta({ label: "Breeze", group: "Movement" }),
  anchor: z
    .enum(["center", "start", "end"])
    .default("center")
    .meta({ label: "Hangs at the", group: "Stage" }),
  light: z
    .enum(["studio", "dawn", "dusk", "lamp"])
    .default("studio")
    .meta({ label: "Light", group: "Stage", optionLabels: { lamp: "Oil lamps" } }),
});
