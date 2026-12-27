// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  effect: z
    .enum(["pulli", "stipple", "pixel", "blur", "stages"])
    .default("pulli")
    .meta({ label: "Effect", group: "Reveal" }),
  trigger: z
    .enum(["pointer", "hover", "scroll"])
    .default("pointer")
    .meta({ label: "Trigger", group: "Reveal" }),
  swap: z.boolean().default(false).meta({ label: "Second image", group: "Reveal" }),
  radius: z
    .number()
    .min(40)
    .max(260)
    .multipleOf(10)
    .default(120)
    .meta({ label: "Radius", group: "Reveal", unit: "px" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Softness", group: "Reveal" }),
  linger: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(1.2)
    .meta({ label: "Linger", group: "Reveal", unit: "s" }),
  cell: z
    .number()
    .min(4)
    .max(16)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Cell", group: "Print", unit: "px" }),
  angle: z
    .number()
    .min(0)
    .max(90)
    .multipleOf(1)
    .default(45)
    .meta({ label: "Angle", group: "Print", unit: "°" }),
  mode: z
    .enum(["mono", "four-ink"])
    .default("mono")
    .meta({ label: "Inks", group: "Print", optionLabels: { mono: "One", "four-ink": "Four" } }),
  invert: z.boolean().default(false).meta({ label: "Invert", group: "Print" }),
  ink: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Ink", group: "Print", control: "color-token" }),
  paper: z
    .enum(["background", ...colorTokens])
    .default("background")
    .meta({ label: "Paper", group: "Print", control: "color-token" }),
  from: z
    .enum(["pointer", "random", "start", "centre"])
    .default("pointer")
    .meta({ label: "From", group: "Squares" }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Bounce", group: "Squares" }),
});
