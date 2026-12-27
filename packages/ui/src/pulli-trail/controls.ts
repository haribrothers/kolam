// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

export const controls = z.object({
  style: z
    .enum([
      "pulli",
      "thread",
      "glow",
      "smoke",
      "swarm",
      "blob",
      "pixel",
      "image",
      "ribbon",
      "text",
      "cross",
    ])
    .default("pulli")
    .meta({ label: "Style", group: "Trail" }),
  size: z
    .number()
    .min(1)
    .max(240)
    .multipleOf(1)
    .default(10)
    .meta({ label: "Size", group: "Trail", unit: "px" }),
  length: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(0.6)
    .meta({ label: "Length", group: "Trail", unit: "s" }),
  lag: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Lag", group: "Trail" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  finish: z
    .enum(["chrome", "jelly", "pearl", "ink"])
    .default("chrome")
    .meta({ label: "Finish", group: "Style" }),
  ribbons: z
    .number()
    .min(1)
    .max(6)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Ribbons", group: "Style" }),
  text: z.string().max(24).default("hello").meta({ label: "Text", group: "Style" }),
  textMode: z.enum(["stamp", "follow"]).default("stamp").meta({ label: "Letters", group: "Style" }),
  clickBurst: z.boolean().default(false).meta({ label: "Burst on click", group: "Style" }),
});
