// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  source: z.enum(["shape", "text"]).default("shape").meta({ label: "Makes a", group: "Subject" }),
  text: z.string().min(1).max(16).default("Kolam").meta({ label: "Word", group: "Subject" }),
  autoplay: number(0, 10, 0.5, 0).meta({
    label: "Next shape after",
    group: "Subject",
    unit: "s",
  }),
  mark: z
    .enum(["pulli", "square", "stroke"])
    .default("pulli")
    .meta({ label: "Mark", group: "Particles" }),
  count: number(500, 8000, 100, 4000).meta({ label: "How many", group: "Particles" }),
  size: number(1, 5, 0.5, 2).meta({ label: "Size", group: "Particles", unit: "px" }),
  density: number(2, 8, 0.5, 4).meta({ label: "Space between", group: "Particles", unit: "px" }),
  glow: z.boolean().default(false).meta({ label: "Glow", group: "Particles" }),
  color: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  highlightColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Highlight", group: "Colour", control: "color-token" }),
  blend: z
    .enum(["motion", "across"])
    .default("motion")
    .meta({
      label: "Colours meet",
      group: "Colour",
      optionLabels: { motion: "As they move", across: "Across the shape" },
    }),
  intro: z
    .enum(["gather", "powder", "swirl", "sweep", "none"])
    .default("gather")
    .meta({ label: "Entrance", group: "Movement" }),
  duration: number(0.4, 4, 0.1, 1.4).meta({ label: "Duration", group: "Movement", unit: "s" }),
  stagger: number(0, 2, 0.1, 0.5).meta({ label: "Stagger", group: "Movement", unit: "s" }),
  drift: number(0, 3, 0.1, 0.6).meta({ label: "Drift", group: "Movement", unit: "px" }),
  depth: number(0, 1, 0.05, 0.4).meta({ label: "Depth", group: "Movement" }),
  repelRadius: number(0, 240, 4, 96).meta({ label: "Reach", group: "Pointer", unit: "px" }),
  repel: number(0, 100, 5, 50).meta({ label: "Push", group: "Pointer" }),
  burst: number(0, 2, 0.1, 1).meta({ label: "Click burst", group: "Pointer" }),
});
