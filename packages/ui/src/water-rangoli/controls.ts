// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["powder", "ether", "magnetic", "molten", "chrome", "heat"])
    .default("powder")
    .meta({ label: "Style", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  color1: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  colorUse: z
    .enum(["order", "speed", "shift"])
    .default("order")
    .meta({
      label: "Colour use",
      group: "Colour",
      optionLabels: { order: "In order", speed: "By flow speed", shift: "Shifting" },
    }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Glow", group: "Colour" }),
  shading: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Shading", group: "Colour" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.55)
    .meta({ label: "Grain", group: "Colour" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Colour" }),
  thickness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Thickness", group: "Flow" }),
  persistence: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Persistence", group: "Flow" }),
  swirl: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Swirl", group: "Flow" }),
  drift: z
    .enum(["around", "down", "up", "left", "right", "none"])
    .default("around")
    .meta({ label: "Drift", group: "Flow" }),
  driftSpeed: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.15)
    .meta({ label: "Drift speed", group: "Flow" }),
  autoStir: z.boolean().default(false).meta({ label: "Stir when idle", group: "Flow" }),
  autoStrength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Idle stir strength", group: "Flow" }),
  stir: z.boolean().default(true).meta({ label: "Stir", group: "Pointer" }),
  force: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Force", group: "Pointer" }),
  brushSize: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brush size", group: "Pointer" }),
  momentum: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Momentum", group: "Pointer" }),
  clickSplash: z.boolean().default(true).meta({ label: "Click splash", group: "Pointer" }),
  splashSize: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Splash size", group: "Pointer" }),
  addPowder: z.boolean().default(false).meta({ label: "Add powder", group: "Pointer" }),
  intro: z
    .enum(["rangoli", "bloom", "none"])
    .default("rangoli")
    .meta({ label: "Intro", group: "Entrance" }),
  seed: z.number().int().min(1).max(999).default(108).meta({ label: "Seed", group: "Entrance" }),
  ...quietControls,
});
