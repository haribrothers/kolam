// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const share = (fallback: number, label: string, group: string) =>
  z.number().min(0).max(1).multipleOf(0.05).default(fallback).meta({ label, group });
const number = (fallback: number, min: number, max: number, label: string, group: string) =>
  z.number().min(min).max(max).multipleOf(0.1).default(fallback).meta({ label, group });

export const controls = z.object({
  transition: z
    .enum(["melt", "wipe", "bend", "ripple", "whirl"])
    .default("melt")
    .meta({ label: "Transition", group: "Change" }),
  duration: number(1, 0.5, 4, "Length", "Change"),
  strength: number(1, 0, 2, "Strength", "Change"),
  scale: number(1.5, 0.5, 4, "Scale", "Change"),
  fringe: share(0.3, "Colour fringe", "Change"),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(7)
    .meta({ label: "Seed", group: "Change" }),
  dragPull: number(1, 0.5, 2, "Drag pull", "Glass"),
  shine: share(0.6, "Shine", "Glass"),
  titleSize: number(1, 0.5, 2, "Title size", "Slides"),
  imageSize: share(0.6, "Image size", "Slides"),
  groundColor: z
    .enum(colorTokens)
    .default("chart-1")
    .meta({ label: "Ground colour", group: "Slides", control: "color-token" }),
  titleColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Title colour", group: "Slides", control: "color-token" }),
  radius: z
    .number()
    .int()
    .min(0)
    .max(48)
    .multipleOf(2)
    .default(16)
    .meta({ label: "Corners", group: "Slides", unit: "px" }),
  captions: z.boolean().default(false).meta({ label: "Captions", group: "Slides" }),
  overlay: share(0, "Shade", "Slides"),
  idleDrift: share(0, "Drift at rest", "Movement"),
  autoplay: z.boolean().default(false).meta({ label: "Autoplay", group: "Movement" }),
  autoplayDelay: z
    .number()
    .int()
    .min(1)
    .max(30)
    .multipleOf(1)
    .default(5)
    .meta({ label: "Autoplay delay", group: "Movement", unit: "s" }),
  loop: z.boolean().default(true).meta({ label: "Loop", group: "Movement" }),
  arrows: z.boolean().default(true).meta({ label: "Arrows", group: "Controls" }),
  dots: z.boolean().default(false).meta({ label: "Dots", group: "Controls" }),
});
