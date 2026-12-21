// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const share = (fallback: number, label: string, group: string) =>
  z.number().min(0).max(1).multipleOf(0.05).default(fallback).meta({ label, group });
const colour = (fallback: (typeof colorTokens)[number], label: string) =>
  z.enum(colorTokens).default(fallback).meta({ label, group: "Light", control: "color-token" });

export const controls = z.object({
  target: z.enum(["image", "text"]).default("image").meta({ label: "Target", group: "Picture" }),
  style: z
    .enum(["ripple", "grid", "turbulence"])
    .default("ripple")
    .meta({ label: "Style", group: "Picture" }),
  text: z.string().max(40).default("Monsoon").meta({ label: "Text", group: "Picture" }),
  grayscale: z.boolean().default(false).meta({ label: "Greys", group: "Picture" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Picture" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Strength", group: "Movement" }),
  recovery: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Recovery", group: "Movement" }),
  fringe: share(0.3, "Colour fringe", "Movement"),
  idle: share(0.2, "Moves by itself", "Movement"),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  brushSize: z
    .number()
    .int()
    .min(30)
    .max(240)
    .multipleOf(10)
    .default(90)
    .meta({ label: "Brush size", group: "Pool", unit: "px" }),
  swirl: share(0.5, "Swirl", "Pool"),
  rings: z
    .number()
    .int()
    .min(1)
    .max(4)
    .multipleOf(1)
    .default(2)
    .meta({ label: "Rings", group: "Pool" }),
  spread: z
    .number()
    .min(1)
    .max(4)
    .multipleOf(0.1)
    .default(2.4)
    .meta({ label: "Spread", group: "Pool" }),
  trailGap: z
    .number()
    .int()
    .min(16)
    .max(160)
    .multipleOf(8)
    .default(56)
    .meta({ label: "Trail gap", group: "Pool", unit: "px" }),
  cells: z
    .number()
    .int()
    .min(4)
    .max(40)
    .multipleOf(1)
    .default(15)
    .meta({ label: "Blocks across", group: "Blocks" }),
  mode: z.enum(["drag", "push", "swirl"]).default("drag").meta({ label: "Mode", group: "Blocks" }),
  softness: share(0, "Softness", "Blocks"),
  sensitivity: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Sensitivity", group: "Tear" }),
  detail: share(0.6, "Detail", "Tear"),
  patternSize: z
    .number()
    .int()
    .min(20)
    .max(240)
    .multipleOf(10)
    .default(90)
    .meta({ label: "Bite size", group: "Tear", unit: "px" }),
  flow: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(0.4)
    .meta({ label: "Creep", group: "Tear" }),
  fray: share(0.3, "Fray at rest", "Tear"),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(7)
    .meta({ label: "Seed", group: "Tear" }),
  reach: z.enum(["card", "page"]).default("card").meta({ label: "Reach", group: "Tear" }),
  travel: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(0.5)
    .meta({ label: "Drift", group: "Tear" }),
  tilt: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(0.5)
    .meta({ label: "Tilt", group: "Tear" }),
  radius: z
    .number()
    .int()
    .min(0)
    .max(48)
    .multipleOf(2)
    .default(12)
    .meta({ label: "Corners", group: "Tear", unit: "px" }),
  lens: z
    .enum(["bulge", "pinch", "swirl"])
    .default("bulge")
    .meta({ label: "Lens", group: "Glass" }),
  bendSize: z
    .number()
    .int()
    .min(40)
    .max(400)
    .multipleOf(10)
    .default(140)
    .meta({ label: "Lens size", group: "Glass", unit: "px" }),
  warp: share(0.3, "Bend at rest", "Glass"),
  warpSize: z
    .number()
    .int()
    .min(40)
    .max(400)
    .multipleOf(10)
    .default(160)
    .meta({ label: "Bend length", group: "Glass", unit: "px" }),
  glint: share(0.5, "Shine", "Light"),
  glintColor: colour("chart-4", "Shine colour"),
  tint: colour("chart-2", "Water colour"),
  tintAmount: share(0.25, "Water tint", "Light"),
  edgeLight: share(0.5, "Edge light", "Light"),
  color: colour("foreground", "Text colour"),
  trigger: z
    .enum(["hover", "click", "both"])
    .default("hover")
    .meta({ label: "Trigger", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  clickStrength: z
    .number()
    .min(0.5)
    .max(3)
    .multipleOf(0.1)
    .default(1.6)
    .meta({ label: "Click strength", group: "Pointer" }),
  pointerSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
});
