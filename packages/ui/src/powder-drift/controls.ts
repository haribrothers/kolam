// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["powder", "petals", "stars", "beads", "flakes", "dashes"])
    .default("powder")
    .meta({ label: "Style", group: "Particles" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Particles" }),
  fill: z.enum(["bowl", "box"]).default("bowl").meta({ label: "Fill", group: "Particles" }),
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
  sizeVariety: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Size variety", group: "Particles" }),
  dot: z
    .enum(["round", "square", "ring", "sparkle"])
    .default("round")
    .meta({ label: "Dot", group: "Particles" }),
  flake: z
    .enum(["crystal", "square", "round"])
    .default("crystal")
    .meta({ label: "Flake", group: "Particles" }),
  pixelSize: z
    .number()
    .int()
    .min(2)
    .max(8)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Pixel size", group: "Particles", unit: "px" }),
  minSize: z
    .number()
    .min(0.02)
    .max(0.15)
    .multipleOf(0.005)
    .default(0.05)
    .meta({ label: "Smallest ball", group: "Particles" }),
  maxSize: z
    .number()
    .min(0.02)
    .max(0.2)
    .multipleOf(0.005)
    .default(0.1)
    .meta({ label: "Largest ball", group: "Particles" }),
  boxDepth: z
    .number()
    .min(0.2)
    .max(1.2)
    .multipleOf(0.05)
    .default(0.45)
    .meta({ label: "Box depth", group: "Particles" }),
  layers: z
    .number()
    .int()
    .min(1)
    .max(12)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Layers", group: "Particles" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.1)
    .meta({ label: "Glow", group: "Particles" }),
  flare: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Flare", group: "Particles" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Twinkle", group: "Particles" }),
  depth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth", group: "Particles" }),
  depthBlur: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth blur", group: "Particles" }),
  links: z.boolean().default(false).meta({ label: "Links", group: "Particles" }),
  linkDistance: z
    .number()
    .int()
    .min(30)
    .max(220)
    .multipleOf(5)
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
  blendColors: z
    .enum(["flow", "cone", "rings", "random"])
    .default("flow")
    .meta({ label: "Blend colours", group: "Colour" }),
  hueSpread: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Hue spread", group: "Colour" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Opacity", group: "Colour" }),
  finish: z
    .enum(["satin", "matte", "gloss", "frosted", "metal"])
    .default("satin")
    .meta({ label: "Finish", group: "Light" }),
  lightColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light colour", group: "Light", control: "color-token" }),
  lightStrength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Light strength", group: "Light" }),
  shadow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Shadow", group: "Light" }),
  motion: z
    .enum(["drift", "fall", "rise", "gather", "bowl", "fly"])
    .default("drift")
    .meta({ label: "Motion", group: "Motion" }),
  speed: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.01)
    .default(0.35)
    .meta({ label: "Speed", group: "Motion" }),
  wind: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Wind", group: "Motion" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Sway", group: "Motion" }),
  gravity: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Gravity", group: "Motion" }),
  bounce: z
    .number()
    .min(0)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Bounce", group: "Motion" }),
  wallBounce: z
    .number()
    .min(0)
    .max(0.9)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Wall bounce", group: "Motion" }),
  friction: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Friction", group: "Motion" }),
  heading: z.enum(["toward", "away"]).default("toward").meta({ label: "Heading", group: "Motion" }),
  ringRadius: z
    .number()
    .int()
    .min(40)
    .max(320)
    .multipleOf(5)
    .default(150)
    .meta({ label: "Ring radius", group: "Motion", unit: "px" }),
  ringWidth: z
    .number()
    .min(0.1)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Ring width", group: "Motion" }),
  ringPull: z
    .number()
    .min(0.05)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Ring pull", group: "Motion" }),
  rest: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Dots outside", group: "Motion" }),
  waveHeight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Wave height", group: "Motion" }),
  waveCount: z
    .number()
    .int()
    .min(0)
    .max(12)
    .multipleOf(1)
    .default(5)
    .meta({ label: "Waves", group: "Motion" }),
  waveSpeed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Wave speed", group: "Motion" }),
  pulse: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Pulse", group: "Motion" }),
  petals: z
    .number()
    .int()
    .min(0)
    .max(12)
    .multipleOf(1)
    .default(8)
    .meta({ label: "Petals", group: "Motion" }),
  turn: z
    .number()
    .min(-3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Turn", group: "Motion" }),
  autoMove: z.boolean().default(false).meta({ label: "Move when idle", group: "Motion" }),
  accumulate: z.boolean().default(false).meta({ label: "Gather at the bottom", group: "Motion" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Motion" }),
  pointer: z
    .enum(["repel", "attract", "parallax", "none"])
    .default("repel")
    .meta({ label: "Pointer", group: "Pointer" }),
  pointerStrength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Pointer" }),
  pointerRadius: z
    .number()
    .int()
    .min(40)
    .max(320)
    .multipleOf(5)
    .default(130)
    .meta({ label: "Radius", group: "Pointer", unit: "px" }),
  pointerSize: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Light size", group: "Pointer" }),
  grab: z.boolean().default(true).meta({ label: "Grab", group: "Pointer" }),
  clickBurst: z.boolean().default(true).meta({ label: "Click burst", group: "Pointer" }),
  ...quietControls,
  intro: z
    .enum(["sprinkle", "gather", "none"])
    .default("sprinkle")
    .meta({ label: "Intro", group: "Entrance", optionLabels: { gather: "Gather in" } }),
});
