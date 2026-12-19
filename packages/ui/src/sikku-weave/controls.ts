// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  columns: z.number().int().min(3).max(32).default(14).meta({ label: "Columns", group: "Pattern" }),
  rows: z.number().int().min(3).max(20).default(8).meta({ label: "Rows", group: "Pattern" }),
  grid: z.enum(["square", "diamond"]).default("square").meta({ label: "Grid", group: "Pattern" }),
  symmetry: z
    .enum(["mirror", "four-way", "rotational", "none"])
    .default("mirror")
    .meta({ label: "Symmetry", group: "Pattern" }),
  loops: z.number().int().min(1).max(6).default(1).meta({ label: "Loops", group: "Pattern" }),
  curve: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Curve", group: "Pattern" }),
  seed: z.number().int().min(1).max(9999).default(108).meta({ label: "Seed", group: "Pattern" }),
  lineColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Line colour", group: "Line", control: "color-token" }),
  lineColor2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Line", control: "color-token" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(6)
    .multipleOf(0.25)
    .default(1.5)
    .meta({ label: "Line width", group: "Line", unit: "px" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Strength", group: "Line" }),
  loopColors: z.boolean().default(false).meta({ label: "Colour per loop", group: "Line" }),
  dots: z.boolean().default(true).meta({ label: "Dots", group: "Line" }),
  dotColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Dot colour", group: "Line", control: "color-token" }),
  dotSize: z
    .number()
    .min(1)
    .max(8)
    .multipleOf(0.5)
    .default(2.5)
    .meta({ label: "Dot size", group: "Line", unit: "px" }),
  mode: z
    .enum(["draw", "trace", "weave"])
    .default("draw")
    .meta({ label: "Mode", group: "Movement" }),
  speed: z
    .number()
    .min(0.1)
    .max(3)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Speed", group: "Movement" }),
  tail: z.number().int().min(1).max(40).default(10).meta({ label: "Tail", group: "Movement" }),
  hold: z
    .number()
    .min(1)
    .max(30)
    .multipleOf(0.5)
    .default(8)
    .meta({ label: "Hold", group: "Movement", unit: "s" }),
  breathing: z.boolean().default(false).meta({ label: "Breathing", group: "Movement" }),
  pointerGlow: z.boolean().default(true).meta({ label: "Pointer glow", group: "Pointer" }),
  pointerRadius: z
    .number()
    .min(0.5)
    .max(6)
    .multipleOf(0.25)
    .default(2)
    .meta({ label: "Pointer radius", group: "Pointer" }),
  clickRedraw: z.boolean().default(true).meta({ label: "Click to redraw", group: "Pointer" }),
  drawIn: z.boolean().default(true).meta({ label: "Draw in", group: "Entrance" }),
  ...quietControls,
});
