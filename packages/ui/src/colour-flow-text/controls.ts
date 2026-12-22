// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. The text is the children.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const colour = (label: string) => ({ label, group: "Colour", control: "color-token" }) as const;

export const controls = z.object({
  children: z.string().min(1).max(60).default("Ship faster").meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  fill: z
    .enum(["gradient", "mesh", "image"])
    .default("gradient")
    .meta({ label: "Fill", group: "Colour" }),
  color1: z.enum(colorTokens).default("chart-1").meta(colour("First colour")),
  color2: z.enum(colorTokens).default("chart-2").meta(colour("Second colour")),
  color3: z.enum(colorTokens).default("accent").meta(colour("Third colour")),
  speed: z
    .enum(["slow", "normal", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
});
