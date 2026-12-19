// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z.enum(["round", "lines"]).default("round").meta({ label: "Style", group: "Look" }),
  mode: z.enum(["sweep", "pulse"]).default("sweep").meta({ label: "Mode", group: "Look" }),
  scale: z
    .number()
    .min(0.3)
    .max(2)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Scale", group: "Look" }),
  rings: z
    .number()
    .int()
    .min(1)
    .max(12)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Rings", group: "Look" }),
  spokes: z
    .number()
    .int()
    .min(0)
    .max(36)
    .multipleOf(1)
    .default(12)
    .meta({ label: "Spokes", group: "Look" }),
  ticks: z.boolean().default(true).meta({ label: "Ticks", group: "Look" }),
  tilt: z
    .number()
    .int()
    .min(0)
    .max(75)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Tilt", group: "Look", unit: "deg" }),
  centerX: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Centre X", group: "Look" }),
  centerY: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Centre Y", group: "Look" }),
  direction: z
    .enum(["vertical", "horizontal", "diagonal"])
    .default("vertical")
    .meta({ label: "Direction", group: "Look" }),
  density: z
    .number()
    .min(0.4)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Density", group: "Look" }),
  waveCount: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Wave count", group: "Look" }),
  waveHeight: z
    .number()
    .min(0)
    .max(2.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave height", group: "Look" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Look", unit: "px" }),
  color: z
    .enum(["muted-foreground", "faint-foreground", "border", ...colorTokens])
    .default("muted-foreground")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  brightness: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brightness", group: "Light" }),
  gridOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Grid opacity", group: "Light" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Glow", group: "Light" }),
  trail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Trail", group: "Light" }),
  fringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Fringe", group: "Light" }),
  screenLines: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Screen lines", group: "Light" }),
  grain: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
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
  contacts: z
    .number()
    .int()
    .min(0)
    .max(16)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Contacts", group: "Contacts" }),
  clutter: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Clutter", group: "Contacts" }),
  pointSize: z
    .number()
    .min(0.4)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Point size", group: "Contacts" }),
  speed: z
    .number()
    .min(-3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  scanSpeed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Scan speed", group: "Movement" }),
  scanGap: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Scan gap", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerEffect: z
    .enum(["part", "pinch"])
    .default("part")
    .meta({ label: "Pointer effect", group: "Pointer" }),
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
