// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  motion: z
    .enum(["pulse", "ripple", "breathe"])
    .default("pulse")
    .meta({ label: "Motion", group: "Look" }),
  count: z
    .number()
    .int()
    .min(1)
    .max(12)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Count", group: "Look" }),
  radius: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Radius", group: "Look" }),
  spacing: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Spacing", group: "Look" }),
  thickness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Thickness", group: "Look" }),
  taper: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Taper", group: "Look" }),
  rotation: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Rotation", group: "Look", unit: "deg" }),
  tilt: z
    .number()
    .int()
    .min(0)
    .max(75)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt", group: "Look", unit: "deg" }),
  color1: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour 1", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Glow", group: "Light" }),
  fringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Fringe", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Grain", group: "Light" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Light" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  expansion: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Expansion", group: "Movement" }),
  spin: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Spin", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(false).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer pull", group: "Pointer" }),
  swell: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Swell", group: "Pointer" }),
  pointerLight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Pointer light", group: "Pointer" }),
  parallax: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Parallax", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  ...quietControls,
});
