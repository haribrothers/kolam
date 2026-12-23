// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const share = (label: string, fallback: number) =>
  z.number().min(0).max(1).multipleOf(0.05).default(fallback).meta({ label, group: "Movement" });

export const controls = z.object({
  speed: z
    .enum(["normal", "slow", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  follow: share("Follow", 0.4),
  stretch: share("Stretch", 0.6),
  color: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Colour", group: "Look", control: "color-token" }),
  align: z.enum(["start", "centre"]).default("start").meta({ label: "Align", group: "Look" }),
  dividers: z.boolean().default(true).meta({ label: "Dividers", group: "Look" }),
});
