// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["soft", "halo", "glass", "filaments", "rings"])
    .default("soft")
    .meta({ label: "Style", group: "Shape" }),
  state: z
    .enum(["idle", "listening", "thinking", "speaking"])
    .default("idle")
    .meta({ label: "State", group: "Shape" }),
  level: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Level", group: "Shape" }),
  sensitivity: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Sensitivity", group: "Shape" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Shape" }),
  size: z
    .number()
    .min(0.2)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Size", group: "Shape" }),
  currents: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Currents", group: "Shape" }),
  bleed: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Bleed", group: "Shape" }),
  wobble: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Wobble", group: "Shape" }),
  rimThreads: z
    .number()
    .int()
    .min(1)
    .max(5)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Rim threads", group: "Shape" }),
  crackle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Crackle", group: "Shape" }),
  dustCount: z
    .number()
    .int()
    .min(0)
    .max(9000)
    .multipleOf(100)
    .default(6000)
    .meta({ label: "Specks", group: "Shape" }),
  dustShape: z
    .enum(["square", "round"])
    .default("square")
    .meta({ label: "Speck shape", group: "Shape" }),
  fill: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Fill", group: "Shape" }),
  count: z
    .number()
    .int()
    .min(1)
    .max(12)
    .multipleOf(1)
    .default(3)
    .meta({ label: "Count", group: "Shape" }),
  height: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Height", group: "Shape" }),
  waviness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Waviness", group: "Shape" }),
  thickness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Thickness", group: "Shape" }),
  spread: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Spread", group: "Shape" }),
  taper: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Taper", group: "Shape" }),
  scale: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Shape" }),
  glass: z.boolean().default(true).meta({ label: "Glass ball", group: "Shape" }),
  glassSize: z
    .number()
    .min(0.5)
    .max(1.2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Glass size", group: "Shape" }),
  radius: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Radius", group: "Shape" }),
  spacing: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Spacing", group: "Shape" }),
  rotation: z
    .number()
    .int()
    .min(-90)
    .max(90)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Rotation", group: "View", unit: "deg" }),
  tilt: z
    .number()
    .int()
    .min(0)
    .max(75)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt", group: "View", unit: "deg" }),
  tiltX: z
    .number()
    .int()
    .min(-75)
    .max(75)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt up", group: "View", unit: "deg" }),
  tiltY: z
    .number()
    .int()
    .min(-75)
    .max(75)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Tilt sideways", group: "View", unit: "deg" }),
  depth: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Depth", group: "View" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  hueShift: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(5)
    .default(0)
    .meta({ label: "Hue shift", group: "Colour", unit: "deg" }),
  saturation: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Saturation", group: "Colour" }),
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
    .default(0.2)
    .meta({ label: "Grain", group: "Light" }),
  highlight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Highlight", group: "Light" }),
  trail: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Trail", group: "Light" }),
  alwaysLit: z.boolean().default(false).meta({ label: "Always lit", group: "Light" }),
  flares: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Flares", group: "Light" }),
  sparks: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sparks", group: "Light" }),
  haze: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Haze", group: "Light" }),
  refraction: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Refraction", group: "Light" }),
  rim: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Rim", group: "Light" }),
  fringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Fringe", group: "Light" }),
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
  energy: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Energy", group: "Movement" }),
  dustMotion: z
    .enum(["rise", "fall", "drift", "orbit"])
    .default("rise")
    .meta({ label: "Dust motion", group: "Movement" }),
  dustSpeed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Dust speed", group: "Movement" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Sway", group: "Movement" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Twinkle", group: "Movement" }),
  motion: z
    .enum(["pulse", "ripple", "breathe"])
    .default("pulse")
    .meta({ label: "Motion", group: "Movement" }),
  expansion: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Expansion", group: "Movement" }),
  spin: z
    .number()
    .min(-1)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Spin", group: "Movement" }),
  paused: z.boolean().default(false).meta({ label: "Paused", group: "Movement" }),
  followPointer: z.boolean().default(true).meta({ label: "Follow the pointer", group: "Pointer" }),
  pointerPull: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Pointer pull", group: "Pointer" }),
  turnOnHover: z.boolean().default(true).meta({ label: "Turn on hover", group: "Pointer" }),
  swell: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Swell", group: "Pointer" }),
  pointerLight: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Pointer light", group: "Pointer" }),
  parallax: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Parallax", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  entrance: z.boolean().default(true).meta({ label: "Entrance", group: "Entrance" }),
  ...quietControls,
});
