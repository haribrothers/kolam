// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  view: z.enum(["landscape", "map"]).default("landscape").meta({ label: "View", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  lines: z
    .number()
    .int()
    .min(8)
    .max(60)
    .multipleOf(1)
    .default(24)
    .meta({ label: "Lines", group: "Look" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(3)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Look", unit: "px" }),
  strongLines: z.boolean().default(true).meta({ label: "Strong lines", group: "Look" }),
  markers: z
    .enum(["none", "plus", "dots"])
    .default("none")
    .meta({ label: "Markers", group: "Look" }),
  glitch: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Glitch", group: "Look" }),
  scale: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Hill size", group: "Land" }),
  detail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Detail", group: "Land" }),
  elevation: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Elevation", group: "Land" }),
  tilt: z
    .number()
    .int()
    .min(0)
    .max(80)
    .multipleOf(1)
    .default(32)
    .meta({ label: "Tilt", group: "Land", unit: "deg" }),
  nearRow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Nearest row", group: "Land" }),
  color: z
    .enum(["faint-foreground", ...colorTokens])
    .default("accent")
    .meta({ label: "Lines", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", "faint-foreground", ...colorTokens])
    .default("transparent")
    .meta({ label: "High lines", group: "Colour", control: "color-token" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Colour" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Grain", group: "Colour" }),
  edgeFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Edge fade", group: "Colour" }),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Opacity", group: "Colour" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Glow", group: "Light" }),
  haze: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Haze", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth blur", group: "Light" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  change: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Change", group: "Movement" }),
  heading: z
    .enum(["toward", "away", "left", "right"])
    .default("toward")
    .meta({ label: "Heading", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer strength", group: "Pointer" }),
  pointerSize: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  pointerEffect: z
    .enum(["raise", "trace", "light"])
    .default("raise")
    .meta({ label: "Pointer effect", group: "Pointer" }),
  trail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Trail", group: "Pointer" }),
  lean: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Lean", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  clickStyle: z
    .enum(["ring", "hill"])
    .default("ring")
    .meta({ label: "Click style", group: "Pointer" }),
  ...quietControls,
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  seed: z
    .number()
    .int()
    .min(1)
    .max(999)
    .multipleOf(1)
    .default(108)
    .meta({ label: "Seed", group: "Entrance" }),
});
