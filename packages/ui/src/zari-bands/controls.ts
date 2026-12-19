// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  bandWidth: z
    .number()
    .int()
    .min(24)
    .max(400)
    .multipleOf(4)
    .default(120)
    .meta({ label: "Band width", group: "Shape", unit: "px" }),
  angle: z
    .number()
    .int()
    .min(0)
    .max(180)
    .multipleOf(5)
    .default(30)
    .meta({ label: "Angle", group: "Shape", unit: "deg" }),
  gap: z
    .number()
    .int()
    .min(0)
    .max(40)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Gap", group: "Shape", unit: "px" }),
  turn: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Turn", group: "Shape" }),
  rippleLength: z
    .number()
    .int()
    .min(40)
    .max(800)
    .multipleOf(10)
    .default(220)
    .meta({ label: "Ripple length", group: "Ripple", unit: "px" }),
  rippleDepth: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ripple depth", group: "Ripple" }),
  seed: z
    .number()
    .int()
    .min(0)
    .max(999)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Arrangement", group: "Ripple" }),
  sheen: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(1.4)
    .meta({ label: "Sheen", group: "Light" }),
  crispness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Crispness", group: "Light" }),
  backLight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Back light", group: "Light" }),
  glow: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Glow", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Grain", group: "Light" }),
  color: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Light", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Back light colour", group: "Colour", control: "color-token" }),
  ground: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Ground", group: "Colour", control: "color-token" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pull", group: "Pointer" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Entrance" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  ...quietControls,
});
