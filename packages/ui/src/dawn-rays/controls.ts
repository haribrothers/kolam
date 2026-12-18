// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

const share = (most = 1) => z.number().min(0).max(most).multipleOf(0.05);

export const controls = z.object({
  origin: z
    .enum(["top", "corner", "side", "horizon", "pillar"])
    .default("top")
    .meta({ label: "Origin", group: "Shape", optionLabels: { corner: "Top corner" } }),
  spread: z
    .number()
    .int()
    .min(4)
    .max(160)
    .default(64)
    .meta({ label: "Spread", group: "Shape", unit: "°" }),
  length: z
    .number()
    .min(0.2)
    .max(2.5)
    .multipleOf(0.05)
    .default(1.1)
    .meta({ label: "Length", group: "Shape" }),
  tilt: z
    .number()
    .int()
    .min(-45)
    .max(45)
    .default(0)
    .meta({ label: "Tilt", group: "Shape", unit: "°" }),
  rayCount: z.number().int().min(1).max(40).default(9).meta({ label: "Rays", group: "Shape" }),
  rayWidth: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ray width", group: "Shape" }),
  softness: share().default(0.8).meta({ label: "Softness", group: "Shape" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Light", control: "color-token" }),
  colors: z.number().int().min(1).max(3).default(1).meta({ label: "Colours", group: "Light" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Light", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Third colour", group: "Light", control: "color-token" }),
  strength: share(2).default(1).meta({ label: "Strength", group: "Light" }),
  glow: share().default(0.45).meta({ label: "Glow", group: "Light" }),
  haze: share().default(0.3).meta({ label: "Haze", group: "Light" }),
  fade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.01)
    .default(0.35)
    .meta({ label: "Fade", group: "Light" }),
  saturation: share(1.5).default(1).meta({ label: "Saturation", group: "Light" }),
  speed: share(3).default(0.6).meta({ label: "Speed", group: "Movement" }),
  sweep: share().default(0.15).meta({ label: "Sweep", group: "Movement" }),
  breathing: z.boolean().default(false).meta({ label: "Breathing", group: "Movement" }),
  shimmer: share().default(0).meta({ label: "Shimmer", group: "Movement" }),
  waver: share().default(0).meta({ label: "Waver", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow pointer", group: "Pointer" }),
  pointerPull: share().default(0.35).meta({ label: "Pointer pull", group: "Pointer" }),
  pointerShadow: z.boolean().default(false).meta({ label: "Pointer shadow", group: "Pointer" }),
  clickPulse: z.boolean().default(false).meta({ label: "Click pulse", group: "Pointer" }),
  ...quietControls,
  fadeIn: z.boolean().default(true).meta({ label: "Fade in", group: "Entrance" }),
});
