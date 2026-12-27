// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["corridor", "spiral", "fall", "road"])
    .default("corridor")
    .meta({ label: "Style", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  scale: z
    .number()
    .min(0.5)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Look" }),
  lines: z
    .number()
    .int()
    .min(1)
    .max(120)
    .multipleOf(1)
    .default(56)
    .meta({ label: "Lines", group: "Look" }),
  layers: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Layers", group: "Look" }),
  twist: z
    .number()
    .min(0.25)
    .max(4)
    .multipleOf(0.05)
    .default(1.5)
    .meta({ label: "Twist", group: "Look" }),
  turn: z.enum(["right", "left"]).default("right").meta({ label: "Turn", group: "Look" }),
  curve: z
    .enum(["winding", "straight", "gentle", "hills", "sharp"])
    .default("winding")
    .meta({ label: "Curve", group: "Look" }),
  bend: z
    .number()
    .min(-2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Bend", group: "Look" }),
  lineWidth: z
    .number()
    .min(0.3)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Line width", group: "Look" }),
  waviness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Waviness", group: "Look" }),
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
  variety: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Variety", group: "Look" }),
  depth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth", group: "Look" }),
  count: z
    .number()
    .int()
    .min(20)
    .max(500)
    .multipleOf(10)
    .default(150)
    .meta({ label: "Count", group: "Look" }),
  density: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Density", group: "Look" }),
  streakWidth: z
    .number()
    .min(0.3)
    .max(4)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Streak width", group: "Look" }),
  streakLength: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Streak length", group: "Look" }),
  zoom: z
    .number()
    .min(0.2)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Zoom", group: "Look" }),
  lanes: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Lanes", group: "Look" }),
  roadWidth: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Road width", group: "Look" }),
  middleWidth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Middle width", group: "Look" }),
  trailCount: z
    .number()
    .int()
    .min(4)
    .max(120)
    .multipleOf(2)
    .default(60)
    .meta({ label: "Trail count", group: "Look" }),
  trailLength: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Trail length", group: "Look" }),
  lightSize: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Light size", group: "Look" }),
  poles: z
    .number()
    .int()
    .min(0)
    .max(12)
    .multipleOf(1)
    .default(5)
    .meta({ label: "Poles", group: "Look" }),
  poleHeight: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pole height", group: "Look" }),
  view: z
    .number()
    .min(0.6)
    .max(1.8)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "View", group: "Look" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", ...colorTokens])
    .default("chart-4")
    .meta({ label: "Colour 2", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", ...colorTokens])
    .default("chart-5")
    .meta({ label: "Colour 3", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 4", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Colour 5", group: "Colour", control: "color-token" }),
  lineColor: z
    .enum(["muted-foreground", "faint-foreground", "border", ...colorTokens])
    .default("muted-foreground")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  pulseColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Pulse colour", group: "Colour", control: "color-token" }),
  wallColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Wall colour", group: "Colour", control: "color-token" }),
  skyColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Sky colour", group: "Colour", control: "color-token" }),
  oncomingColor: z
    .enum(colorTokens)
    .default("chart-2")
    .meta({ label: "Oncoming colour", group: "Colour", control: "color-token" }),
  roadColor: z
    .enum(["muted-foreground", "faint-foreground", "border", ...colorTokens])
    .default("muted-foreground")
    .meta({ label: "Road colour", group: "Colour", control: "color-token" }),
  poleColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Pole colour", group: "Colour", control: "color-token" }),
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
    .default(0.5)
    .meta({ label: "Glow", group: "Light" }),
  pulseSoftness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Pulse softness", group: "Light" }),
  wallOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Wall opacity", group: "Light" }),
  nearFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.1)
    .meta({ label: "Near fade", group: "Light" }),
  farFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Far fade", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth blur", group: "Light" }),
  colorSpread: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Colour spread", group: "Light" }),
  headGlow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Head glow", group: "Light" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Twinkle", group: "Light" }),
  skyGlow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sky glow", group: "Light" }),
  roadOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Road opacity", group: "Light" }),
  reflections: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Reflections", group: "Light" }),
  dust: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Dust", group: "Light" }),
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
  pulseCount: z
    .number()
    .int()
    .min(0)
    .max(60)
    .multipleOf(1)
    .default(30)
    .meta({ label: "Pulse count", group: "Movement" }),
  pulseLength: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pulse length", group: "Movement" }),
  pulseWidth: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pulse width", group: "Movement" }),
  pulseSpeed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Pulse speed", group: "Movement" }),
  travel: z
    .enum(["inward", "outward"])
    .default("inward")
    .meta({ label: "Travel", group: "Movement" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sway", group: "Movement" }),
  streaks: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Streaks", group: "Movement" }),
  spin: z
    .number()
    .min(-3)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Spin", group: "Movement" }),
  colorSpeed: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Colour speed", group: "Movement" }),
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
  steer: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Steer", group: "Pointer" }),
  lens: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Lens", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  holdToRush: z.boolean().default(true).meta({ label: "Hold to rush", group: "Pointer" }),
  rush: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Rush", group: "Pointer" }),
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
