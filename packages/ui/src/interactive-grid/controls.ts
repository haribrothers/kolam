// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens, neutralTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  effect: z
    .enum(["light", "ripple", "turn", "spring"])
    .default("light")
    .meta({ label: "Effect", group: "Grid" }),
  cell: z
    .enum(["square", "dot", "line", "shape", "cube"])
    .default("square")
    .meta({ label: "Cell", group: "Grid" }),
  shape: z
    .enum(["hexagon", "triangle", "diamond", "circle", "tile"])
    .default("hexagon")
    .meta({ label: "Shape", group: "Grid" }),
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
  cellSize: z
    .number()
    .int()
    .min(12)
    .max(120)
    .multipleOf(1)
    .default(28)
    .meta({ label: "Cell size", group: "Grid", unit: "px" }),
  dotSize: z
    .number()
    .min(1)
    .max(10)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Dot size", group: "Grid", unit: "px" }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1)
    .meta({ label: "Line width", group: "Grid", unit: "px" }),
  lineStyle: z
    .enum(["solid", "dashed", "dots", "crosses"])
    .default("solid")
    .meta({ label: "Line style", group: "Grid" }),
  gap: z.number().min(0).max(0.6).multipleOf(0.02).default(0).meta({ label: "Gap", group: "Grid" }),
  roundness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Roundness", group: "Grid" }),
  tiltX: z
    .number()
    .int()
    .min(-50)
    .max(50)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt back", group: "View", unit: "deg" }),
  tiltY: z
    .number()
    .int()
    .min(-50)
    .max(50)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt aside", group: "View", unit: "deg" }),
  angle: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Angle", group: "View", unit: "deg" }),
  perspective: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Perspective", group: "View" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Light colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Outer colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum([...neutralTokens, ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Grid colour", group: "Colour", control: "color-token" }),
  fillColor: z
    .enum([...neutralTokens, ...colorTokens])
    .default("accent-subtle")
    .meta({ label: "Fill colour", group: "Colour", control: "color-token" }),
  faceColor: z
    .enum([...neutralTokens, ...colorTokens])
    .default("border")
    .meta({ label: "Face colour", group: "Colour", control: "color-token" }),
  edgeColor: z
    .enum([...neutralTokens, ...colorTokens])
    .default("muted-foreground")
    .meta({ label: "Edge colour", group: "Colour", control: "color-token" }),
  rainbow: z.boolean().default(false).meta({ label: "Rainbow", group: "Colour" }),
  restOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Rest opacity", group: "Light" }),
  fillOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Fill opacity", group: "Light" }),
  faceOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Face opacity", group: "Light" }),
  shading: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Shading", group: "Light" }),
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
    .default(0.3)
    .meta({ label: "Glow", group: "Light" }),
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
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  drift: z
    .enum(["none", "up", "down", "left", "right", "diagonal"])
    .default("none")
    .meta({ label: "Drift", group: "Movement" }),
  wander: z.boolean().default(true).meta({ label: "Wander", group: "Movement" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Twinkle", group: "Movement" }),
  autoRipple: z
    .enum(["center", "random", "none"])
    .default("center")
    .meta({ label: "Own rings", group: "Movement", optionLabels: { center: "Centre" } }),
  rippleEvery: z
    .number()
    .min(1)
    .max(10)
    .multipleOf(0.1)
    .default(2)
    .meta({ label: "Ring every", group: "Movement", unit: "s" }),
  rippleSpeed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Ring speed", group: "Movement" }),
  rippleSize: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ring size", group: "Movement" }),
  rippleStrength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Ring strength", group: "Movement" }),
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
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer size", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  clickReach: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Click reach", group: "Pointer" }),
  reach: z.enum(["area", "cell"]).default("area").meta({ label: "Reach", group: "Pointer" }),
  falloff: z
    .enum(["smooth", "linear", "sharp"])
    .default("smooth")
    .meta({ label: "Falloff", group: "Pointer" }),
  hold: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.1)
    .meta({ label: "Hold", group: "Pointer", unit: "s" }),
  fadeTime: z
    .number()
    .min(0.1)
    .max(4)
    .multipleOf(0.02)
    .default(0.48)
    .meta({ label: "Fade time", group: "Pointer", unit: "s" }),
  trail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Trail", group: "Pointer" }),
  mode: z
    .enum(["around", "toward", "spiral", "poles"])
    .default("around")
    .meta({ label: "Mode", group: "Turn" }),
  mark: z.enum(["line", "arrow", "needle"]).default("line").meta({ label: "Mark", group: "Turn" }),
  markLength: z
    .number()
    .min(0.3)
    .max(1.6)
    .multipleOf(0.05)
    .default(0.85)
    .meta({ label: "Mark length", group: "Turn" }),
  maxAngle: z
    .number()
    .int()
    .min(10)
    .max(90)
    .multipleOf(5)
    .default(90)
    .meta({ label: "Most turn", group: "Turn", unit: "deg" }),
  inertia: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Inertia", group: "Turn" }),
  delay: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Delay", group: "Turn" }),
  scatter: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Scatter", group: "Turn" }),
  brush: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Brush", group: "Turn" }),
  stretch: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Stretch", group: "Answer" }),
  bounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bounce", group: "Answer" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Strength", group: "Answer" }),
  tension: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.45)
    .meta({ label: "Tension", group: "Answer" }),
  returnTime: z
    .number()
    .min(0.3)
    .max(4)
    .multipleOf(0.1)
    .default(1.3)
    .meta({ label: "Return time", group: "Answer", unit: "s" }),
  swell: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Swell", group: "Answer" }),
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
