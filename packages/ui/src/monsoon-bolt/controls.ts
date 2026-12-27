// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  bolts: z
    .number()
    .int()
    .min(1)
    .max(4)
    .multipleOf(1)
    .default(1)
    .meta({ label: "Bolts", group: "Look" }),
  spread: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Spread", group: "Look" }),
  branches: z
    .number()
    .int()
    .min(0)
    .max(8)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Branches", group: "Look" }),
  jitter: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Jitter", group: "Look" }),
  thickness: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Thickness", group: "Look" }),
  size: z
    .number()
    .min(0.3)
    .max(1.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Size", group: "Look" }),
  angle: z
    .number()
    .int()
    .min(-60)
    .max(60)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Angle", group: "Look", unit: "deg" }),
  offsetX: z
    .number()
    .min(-0.5)
    .max(0.5)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Offset X", group: "Look" }),
  color: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Glow", group: "Light" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Light" }),
  waver: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Waver", group: "Light" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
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
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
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
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  ...quietControls,
});
