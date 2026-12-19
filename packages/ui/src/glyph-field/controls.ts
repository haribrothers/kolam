// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z
    .enum(["terminal", "gradient", "neon", "letters", "calm"])
    .default("terminal")
    .meta({ label: "Style", group: "Look" }),
  quality: z
    .enum(["medium", "low", "high"])
    .default("medium")
    .meta({ label: "Quality", group: "Look" }),
  glyphs: z.string().max(64).default("blocks").meta({ label: "Glyphs", group: "Look" }),
  size: z
    .number()
    .int()
    .min(6)
    .max(48)
    .multipleOf(1)
    .default(24)
    .meta({ label: "Glyph size", group: "Look", unit: "px" }),
  density: z
    .number()
    .min(0.5)
    .max(1.5)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Density", group: "Look" }),
  spacing: z
    .number()
    .min(0.6)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Spacing", group: "Look" }),
  scale: z
    .number()
    .min(0.3)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Scale", group: "Look" }),
  swirl: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Swirl", group: "Look" }),
  effect: z.enum(["none", "glitch"]).default("none").meta({ label: "Effect", group: "Look" }),
  faults: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Faults", group: "Look" }),
  faultShift: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Fault shift", group: "Look" }),
  shape: z
    .enum(["horizon", "rise", "pinch", "eclipse"])
    .default("horizon")
    .meta({ label: "Shape", group: "Look" }),
  softness: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Softness", group: "Look" }),
  depth: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Depth", group: "Look" }),
  tilt: z
    .number()
    .int()
    .min(-60)
    .max(60)
    .multipleOf(1)
    .default(14)
    .meta({ label: "Tilt", group: "Look", unit: "deg" }),
  roll: z
    .number()
    .int()
    .min(-180)
    .max(180)
    .multipleOf(1)
    .default(0)
    .meta({ label: "Roll", group: "Look", unit: "deg" }),
  viewAngle: z
    .number()
    .int()
    .min(20)
    .max(110)
    .multipleOf(1)
    .default(60)
    .meta({ label: "View angle", group: "Look", unit: "deg" }),
  edgeBlur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Edge blur", group: "Look" }),
  roundScreen: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Round screen", group: "Look" }),
  screenLines: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Screen lines", group: "Look" }),
  fringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Fringe", group: "Look" }),
  vignette: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Vignette", group: "Look" }),
  centerFade: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Centre fade", group: "Look" }),
  color: z
    .enum(["faint-foreground", ...colorTokens])
    .default("chart-2")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(["transparent", "faint-foreground", ...colorTokens])
    .default("transparent")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(["transparent", "faint-foreground", ...colorTokens])
    .default("transparent")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  color4: z
    .enum(["transparent", "faint-foreground", ...colorTokens])
    .default("transparent")
    .meta({ label: "Fourth colour", group: "Colour", control: "color-token" }),
  color5: z
    .enum(["transparent", "faint-foreground", ...colorTokens])
    .default("transparent")
    .meta({ label: "Fifth colour", group: "Colour", control: "color-token" }),
  restColor: z
    .enum(["faint-foreground", ...colorTokens])
    .default("faint-foreground")
    .meta({ label: "Rest colour", group: "Colour", control: "color-token" }),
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
  glyphOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Glyph opacity", group: "Colour" }),
  glowOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Glow opacity", group: "Colour" }),
  restOpacity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Rest opacity", group: "Colour" }),
  glow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Glow", group: "Light" }),
  afterglow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Afterglow", group: "Light" }),
  depthBlur: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Depth blur", group: "Light" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  twinkle: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Twinkle", group: "Movement" }),
  flow: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Flow", group: "Movement" }),
  turn: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Turn", group: "Movement" }),
  sway: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Sway", group: "Movement" }),
  trails: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Trails", group: "Movement" }),
  change: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Change", group: "Movement" }),
  changeRate: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Change rate", group: "Movement" }),
  smooth: z.boolean().default(true).meta({ label: "Smooth", group: "Movement" }),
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
  pointerScramble: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Scramble", group: "Pointer" }),
  pointerHeat: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.6)
    .meta({ label: "Pointer heat", group: "Pointer" }),
  clickEffect: z.boolean().default(true).meta({ label: "Click effect", group: "Pointer" }),
  clickStyle: z
    .enum(["tear", "settle", "burst", "ring"])
    .default("tear")
    .meta({ label: "Click style", group: "Pointer" }),
  text: z.string().max(12).default("").meta({ label: "Word", group: "Word" }),
  textPlace: z
    .enum(["bottom", "center", "top"])
    .default("bottom")
    .meta({ label: "Word place", group: "Word", optionLabels: { center: "Centre" } }),
  textSize: z
    .number()
    .min(0.4)
    .max(2)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Word size", group: "Word" }),
  textBlocks: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Word blocks", group: "Word" }),
  textColor: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Word colour", group: "Word", control: "color-token" }),
  textColor2: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Word second colour", group: "Word", control: "color-token" }),
  textColor3: z
    .enum(["transparent", ...colorTokens])
    .default("transparent")
    .meta({ label: "Word third colour", group: "Word", control: "color-token" }),
  textWave: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Word wave", group: "Word" }),
  textWaveSpeed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.05)
    .default(1)
    .meta({ label: "Wave speed", group: "Word" }),
  textTilt: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.5)
    .meta({ label: "Word tilt", group: "Word" }),
  textFringe: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.3)
    .meta({ label: "Word fringe", group: "Word" }),
  textHue: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.4)
    .meta({ label: "Word hue", group: "Word" }),
  textSway: z.boolean().default(true).meta({ label: "Word sway", group: "Word" }),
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
