// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  layout: z
    .enum(["profile", "art", "pass"])
    .default("profile")
    .meta({ label: "Layout", group: "Card" }),
  width: z
    .number()
    .min(240)
    .max(420)
    .multipleOf(4)
    .default(320)
    .meta({ label: "Width", group: "Card", unit: "px" }),
  radius: z
    .number()
    .min(0)
    .max(32)
    .multipleOf(1)
    .default(18)
    .meta({ label: "Corners", group: "Card", unit: "px" }),
  back: z.boolean().default(true).meta({ label: "Has a back", group: "Card" }),
  shadow: z.boolean().default(true).meta({ label: "Shadow", group: "Card" }),
  pattern: z
    .enum(["zari", "kolam", "pulli", "petals", "peacock", "ripples", "plain"])
    .default("zari")
    .meta({ label: "Pattern", group: "Foil" }),
  palette: z
    .enum(["gold", "spectrum", "accent", "silver", "custom"])
    .default("gold")
    .meta({ label: "Palette", group: "Foil" }),
  foilColor1: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "First colour", group: "Foil", control: "color-token" }),
  foilColor2: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Second colour", group: "Foil", control: "color-token" }),
  finish: z
    .enum(["foil", "mirror", "glitter"])
    .default("foil")
    .meta({ label: "Finish", group: "Foil" }),
  intensity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Intensity", group: "Foil" }),
  patternScale: z
    .number()
    .min(0.5)
    .max(2.5)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pattern scale", group: "Foil" }),
  glare: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Glare", group: "Foil" }),
  edgeSparkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Edge sparkle", group: "Foil" }),
  frame: z
    .number()
    .min(0)
    .max(16)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Frame", group: "Foil", unit: "px" }),
  foilThroughArt: z
    .boolean()
    .default(true)
    .meta({ label: "Keep the art's middle clear", group: "Foil" }),
  tilt: z.boolean().default(true).meta({ label: "Tilt", group: "Movement" }),
  maxTilt: z
    .number()
    .min(0)
    .max(25)
    .multipleOf(1)
    .default(12)
    .meta({ label: "Most tilt", group: "Movement", unit: "°" }),
  hoverLift: z
    .number()
    .min(1)
    .max(1.1)
    .multipleOf(0.01)
    .default(1.03)
    .meta({ label: "Hover lift", group: "Movement", unit: "×" }),
  parallax: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Parallax", group: "Movement" }),
  idleShimmer: z.boolean().default(true).meta({ label: "Idle shimmer", group: "Movement" }),
  intro: z.boolean().default(true).meta({ label: "Light sweeps in", group: "Movement" }),
});
