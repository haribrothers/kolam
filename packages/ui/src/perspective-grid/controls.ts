// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  shape: z.enum(["floor", "room"]).default("floor").meta({ label: "Shape", group: "Grid" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Grid" }),
  scale: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Grid" }),
  cells: z
    .number()
    .int()
    .min(4)
    .max(40)
    .multipleOf(1)
    .default(16)
    .meta({ label: "Cells", group: "Grid" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1.5)
    .meta({ label: "Line width", group: "Grid", unit: "px" }),
  lineStyle: z
    .enum(["solid", "dashed", "dots"])
    .default("solid")
    .meta({ label: "Line style", group: "Grid" }),
  horizon: z
    .number()
    .int()
    .min(10)
    .max(80)
    .multipleOf(1)
    .default(42)
    .meta({ label: "Horizon", group: "View", unit: "%" }),
  depth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth", group: "View" }),
  lean: z.number().min(0).max(2).multipleOf(0.05).default(1).meta({ label: "Lean", group: "View" }),
  color: z
    .enum(colorTokens)
    .default("chart-3")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Pointer colour", group: "Colour", control: "color-token" }),
  depthFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Depth fade", group: "Light" }),
  shading: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Shading", group: "Light" }),
  reflection: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Reflection", group: "Light" }),
  points: z.boolean().default(true).meta({ label: "Points", group: "Light" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Light" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Glow", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.08)
    .meta({ label: "Grain", group: "Light" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Light" }),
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
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  scan: z.boolean().default(false).meta({ label: "Scan", group: "Scan" }),
  scanTo: z.enum(["far", "near", "both"]).default("far").meta({ label: "Scan to", group: "Scan" }),
  scanTime: z
    .number()
    .min(1)
    .max(10)
    .multipleOf(0.5)
    .default(4)
    .meta({ label: "Scan time", group: "Scan", unit: "s" }),
  scanPause: z
    .number()
    .min(0)
    .max(10)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Scan pause", group: "Scan", unit: "s" }),
  scanWidth: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Scan width", group: "Scan" }),
  scanTrail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Scan trail", group: "Scan" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer pull", group: "Pointer" }),
  pointerSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  clickStyle: z
    .enum(["ring", "scan", "none"])
    .default("ring")
    .meta({ label: "Click style", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(108)
    .meta({ label: "Seed", group: "Entrance" }),
  ...quietControls,
});
