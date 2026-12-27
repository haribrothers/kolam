// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  shape: z.enum(["flat", "curved"]).default("flat").meta({ label: "Shape", group: "Shape" }),
  bend: number(-6, 6, 0.5, 3).meta({ label: "Bend", group: "Shape" }),
  cardWidth: number(120, 400, 4, 184).meta({ label: "Card width", group: "Shape", unit: "px" }),
  aspect: z
    .enum(["square", "portrait", "landscape"])
    .default("square")
    .meta({ label: "Card shape", group: "Shape" }),
  gap: number(0, 80, 2, 24).meta({ label: "Gap", group: "Shape", unit: "px" }),
  radius: number(0, 32, 1, 14).meta({ label: "Corners", group: "Shape", unit: "px" }),
  wave: number(0, 1, 0.05, 0).meta({ label: "Wave", group: "Movement" }),
  snap: z.boolean().default(true).meta({ label: "Snap to a card", group: "Movement" }),
  openOnClick: z
    .boolean()
    .default(false)
    .meta({ label: "Click opens the middle card", group: "Movement" }),
  autoplay: z.boolean().default(false).meta({ label: "Autoplay", group: "Autoplay" }),
  interval: number(1, 8, 0.5, 3).meta({ label: "Step every", group: "Autoplay", unit: "s" }),
  captions: z
    .enum(["front", "all", "none"])
    .default("front")
    .meta({
      label: "Captions",
      group: "Look",
      optionLabels: { front: "Middle card", all: "All cards" },
    }),
  edgeFade: number(0, 0.4, 0.02, 0.12).meta({ label: "Edge fade", group: "Look" }),
  reflection: number(0, 1, 0.05, 0).meta({ label: "Reflection", group: "Look" }),
});
