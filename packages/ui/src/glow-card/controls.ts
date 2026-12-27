// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

/** A dot's colours: a quiet neutral first, then the theme colour tokens. */
const dotColors = ["muted-foreground", ...colorTokens] as const;
const share = (value: number) => z.number().min(0).max(1).multipleOf(0.05).default(value);

export const controls = z.object({
  light: z.enum(["soft", "pulli"]).default("soft").meta({ label: "Light", group: "Look" }),
  glowSize: z
    .number()
    .int()
    .min(30)
    .max(90)
    .default(60)
    .meta({ label: "Glow size", group: "Look", unit: "%" }),
  intensity: z.number().min(0.1).max(0.35).multipleOf(0.05).default(0.2).meta({
    label: "Intensity",
    group: "Look",
  }),
  dotShape: z
    .enum(["circle", "square", "diamond"])
    .default("circle")
    .meta({ label: "Dot shape", group: "Dots" }),
  dotSize: z
    .number()
    .min(1)
    .max(6)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Dot size", group: "Dots", unit: "px" }),
  dotGap: z
    .number()
    .int()
    .min(4)
    .max(20)
    .default(6)
    .meta({ label: "Dot gap", group: "Dots", unit: "px" }),
  middleFade: share(0).meta({ label: "Middle fade", group: "Dots" }),
  glow: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Glow colour", group: "Colour", control: "color-token" }),
  color1: z
    .enum(dotColors)
    .default("accent")
    .meta({ label: "Colour 1", group: "Colour", control: "color-token" }),
  color2: z
    .enum(dotColors)
    .default("chart-4")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(dotColors)
    .default("chart-5")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  trigger: z
    .enum(["hover", "click", "always"])
    .default("hover")
    .meta({ label: "Trigger", group: "Movement" }),
  from: z.enum(["center", "pointer"]).default("center").meta({ label: "From", group: "Movement" }),
  spreadTime: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(0.8)
    .meta({ label: "Spread time", group: "Movement", unit: "s" }),
  twinkle: share(0.7).meta({ label: "Twinkle", group: "Movement" }),
  swell: share(0.6).meta({ label: "Swell", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
});
