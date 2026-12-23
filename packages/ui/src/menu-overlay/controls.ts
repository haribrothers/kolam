// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const colour = (label: string, fallback: (typeof colorTokens)[number]) =>
  z.enum(colorTokens).default(fallback).meta({ label, group: "Look", control: "color-token" });

export const controls = z.object({
  style: z
    .enum(["list", "bubbles", "cards"])
    .default("list")
    .meta({ label: "Style", group: "Look" }),
  color: colour("Colour", "accent"),
  color2: colour("Second colour", "chart-2"),
  numbers: z.boolean().default(true).meta({ label: "Numbers", group: "Look" }),
  side: z.enum(["end", "start"]).default("end").meta({ label: "Side", group: "Opening" }),
  panels: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(1)
    .default(2)
    .meta({ label: "Panels", group: "Opening" }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Bounce", group: "Opening" }),
  openOn: z.enum(["click", "hover"]).default("click").meta({ label: "Open on", group: "Opening" }),
});
