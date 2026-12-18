// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

const share = (most = 1, least = 0) => z.number().min(least).max(most).multipleOf(0.05);
const pixels = (least: number, most: number) => z.number().int().min(least).max(most).multipleOf(5);

export const controls = z.object({
  style: z
    .enum(["powder", "petals", "stars", "beads"])
    .default("powder")
    .meta({ label: "Style", group: "Particles" }),
  count: z
    .number()
    .int()
    .min(20)
    .max(1500)
    .multipleOf(10)
    .default(420)
    .meta({ label: "Count", group: "Particles" }),
  size: z
    .number()
    .min(1)
    .max(16)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Size", group: "Particles", unit: "px" }),
  sizeVariety: share().default(0.6).meta({ label: "Size variety", group: "Particles" }),
  glow: share().default(0.1).meta({ label: "Glow", group: "Particles" }),
  twinkle: share().default(0.15).meta({ label: "Twinkle", group: "Particles" }),
  depth: share().default(0.5).meta({ label: "Depth", group: "Particles" }),
  links: z.boolean().default(false).meta({ label: "Links", group: "Particles" }),
  linkDistance: pixels(30, 220)
    .default(90)
    .meta({ label: "Link distance", group: "Particles", unit: "px" }),
  color1: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  colorSpread: z
    .enum(["random", "depth", "pointer"])
    .default("random")
    .meta({
      label: "Colour spread",
      group: "Colour",
      optionLabels: { depth: "By depth", pointer: "By distance from pointer" },
    }),
  opacity: share().default(0.85).meta({ label: "Opacity", group: "Colour" }),
  motion: z
    .enum(["drift", "fall", "rise", "gather", "bowl"])
    .default("drift")
    .meta({ label: "Motion", group: "Motion" }),
  speed: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.01)
    .default(0.35)
    .meta({ label: "Speed", group: "Motion" }),
  wind: share(1, -1).default(0).meta({ label: "Wind", group: "Motion" }),
  sway: share().default(0.3).meta({ label: "Sway", group: "Motion" }),
  gravity: share(2).default(1).meta({ label: "Gravity", group: "Motion" }),
  bounce: share(0.9).default(0.35).meta({ label: "Bounce", group: "Motion" }),
  ringRadius: pixels(40, 320)
    .default(150)
    .meta({ label: "Ring radius", group: "Motion", unit: "px" }),
  ringPull: share(1, 0.05).default(0.5).meta({ label: "Ring pull", group: "Motion" }),
  petals: z.number().int().min(0).max(12).default(8).meta({ label: "Petals", group: "Motion" }),
  autoMove: z.boolean().default(false).meta({ label: "Move when idle", group: "Motion" }),
  accumulate: z.boolean().default(false).meta({ label: "Gather at the bottom", group: "Motion" }),
  pointer: z
    .enum(["repel", "attract", "parallax", "none"])
    .default("repel")
    .meta({ label: "Pointer", group: "Pointer" }),
  pointerStrength: share(2).default(0.8).meta({ label: "Strength", group: "Pointer" }),
  pointerRadius: pixels(40, 320)
    .default(130)
    .meta({ label: "Radius", group: "Pointer", unit: "px" }),
  clickBurst: z.boolean().default(true).meta({ label: "Click burst", group: "Pointer" }),
  ...quietControls,
  intro: z
    .enum(["sprinkle", "gather", "none"])
    .default("sprinkle")
    .meta({ label: "Intro", group: "Entrance", optionLabels: { gather: "Gather in" } }),
});
