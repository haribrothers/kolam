// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  depth: number(2, 6, 1, 4).meta({ label: "Cards in view", group: "Rail" }),
  spacing: number(80, 400, 10, 220).meta({ label: "Spacing", group: "Rail", unit: "px" }),
  spread: number(0, 240, 5, 90).meta({ label: "Spread", group: "Rail", unit: "px" }),
  turn: number(0, 45, 1, 22).meta({ label: "Turn", group: "Rail", unit: "°" }),
  turnSide: z.enum(["end", "start"]).default("end").meta({ label: "Turns to", group: "Rail" }),
  rise: number(0, 80, 2, 0).meta({ label: "Rise", group: "Rail", unit: "px" }),
  cardWidth: number(140, 400, 4, 204).meta({ label: "Card width", group: "Cards", unit: "px" }),
  aspect: z
    .enum(["square", "portrait", "landscape"])
    .default("square")
    .meta({ label: "Card shape", group: "Cards" }),
  radius: number(0, 32, 1, 14).meta({ label: "Corners", group: "Cards", unit: "px" }),
  falloff: number(0, 0.6, 0.02, 0.2).meta({ label: "Falloff", group: "Distance" }),
  blur: number(0, 20, 1, 6).meta({ label: "Blur", group: "Distance", unit: "px" }),
  tint: z
    .enum(["background", ...colorTokens])
    .default("background")
    .meta({ label: "Tint", group: "Distance", control: "color-token" }),
  autoplay: z.boolean().default(false).meta({ label: "Autoplay", group: "Movement" }),
  interval: number(1, 8, 0.2, 3.2).meta({ label: "Step every", group: "Movement", unit: "s" }),
  loop: z.boolean().default(true).meta({ label: "Loop", group: "Movement" }),
});
