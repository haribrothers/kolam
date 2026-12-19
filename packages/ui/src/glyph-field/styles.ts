import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const glyphFieldStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full font-mono",
    fallback: "absolute inset-0 flex size-full flex-col items-center px-6 py-10 font-mono",
    glyphs: "absolute inset-0",
    word: "relative font-bold text-6xl",
  },
  variants: {
    place: {
      top: { fallback: "justify-start" },
      center: { fallback: "justify-center" },
      bottom: { fallback: "justify-end" },
    },
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface GlyphFieldProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "arcade-phosphor"
   */
  preset?:
    | "arcade-phosphor"
    | "railway-board"
    | "marigold-horizon"
    | "diya-flame"
    | "lunar-eclipse"
    | "bazaar-neon"
    | "deep-sea"
    | "palm-leaf"
    | "monsoon-code"
    | "night-letters"
    | "kolam-spelled";
  /**
   * Lit shapes on an old screen, one glow printed in glyphs, a cloud of lit glyphs, rows of changing letters, or a quiet field.
   * @default "terminal"
   */
  style?: "terminal" | "gradient" | "neon" | "letters" | "calm";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * `blocks`, `dots`, `letters`, or your own characters.
   * @default "blocks"
   */
  glyphs?: string;
  /**
   * How large a glyph is, in px.
   * @default 11
   */
  size?: number;
  /**
   * How close together the glyphs are.
   * @default 1
   */
  density?: number;
  /**
   * How large the shapes of light are.
   * @default 1
   */
  scale?: number;
  /**
   * `glitch` shifts bands of glyphs sideways now and then, never more than 3 times a second.
   * @default "none"
   */
  effect?: "none" | "glitch";
  /**
   * gradient: the shape of the glow.
   * @default "horizon"
   */
  shape?: "horizon" | "rise" | "pinch" | "eclipse";
  /**
   * gradient: how softly the glow fades into the ground.
   * @default 0.5
   */
  softness?: number;
  /**
   * neon: how deep the cloud is.
   * @default 1
   */
  depth?: number;
  /**
   * neon: how far the cloud is tipped, in degrees.
   * @default 14
   */
  tilt?: number;
  /**
   * terminal: how much the screen bulges.
   * @default 0.35
   */
  roundScreen?: number;
  /**
   * terminal: how dark the lines across the screen are.
   * @default 0.3
   */
  screenLines?: number;
  /**
   * terminal, neon: how far the colours of a glyph split.
   * @default 0.3
   */
  fringe?: number;
  /**
   * terminal: how dark the corners of the screen are.
   * @default 0.4
   */
  vignette?: number;
  /**
   * letters: how much the middle of the box is left clear.
   * @default 0
   */
  centerFade?: number;
  /**
   * The first colour: a theme colour, or any CSS colour. With `calm` it is the only one.
   * @default "chart-2"
   */
  color?: "faint-foreground" | ColorToken | CssColor;
  /**
   * The second colour, for brighter glyphs.
   * @default "chart-4"
   */
  color2?: "faint-foreground" | ColorToken | CssColor;
  /**
   * The third colour.
   * @default "chart-4"
   */
  color3?: "faint-foreground" | ColorToken | CssColor;
  /**
   * neon: the fourth colour.
   * @default "chart-3"
   */
  color4?: "faint-foreground" | ColorToken | CssColor;
  /**
   * neon: the fifth colour.
   * @default "chart-5"
   */
  color5?: "faint-foreground" | ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0
   */
  grain?: number;
  /**
   * How far it fades toward the edges of the box, 0 to 1.
   * @default 0
   */
  edgeFade?: number;
  /**
   * How much of it shows over the ground.
   * @default 1
   */
  opacity?: number;
  /**
   * gradient: how much of the glyphs shows.
   * @default 1
   */
  glyphOpacity?: number;
  /**
   * gradient: how much of the light behind the glyphs shows.
   * @default 0.5
   */
  glowOpacity?: number;
  /**
   * letters: how much of the unlit letters shows.
   * @default 0.35
   */
  restOpacity?: number;
  /**
   * How much light spills from the glyphs.
   * @default 0.6
   */
  glow?: number;
  /**
   * terminal: how long a glyph goes on glowing after the light has passed.
   * @default 0.5
   */
  afterglow?: number;
  /**
   * gradient: how soft the glyphs are far from the light.
   * @default 0.3
   */
  depthBlur?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * How much single glyphs brighten and dim.
   * @default 0.4
   */
  twinkle?: number;
  /**
   * gradient, letters: how much the light moves through the field.
   * @default 0.5
   */
  flow?: number;
  /**
   * neon: how fast the cloud turns.
   * @default 0.3
   */
  turn?: number;
  /**
   * neon: how far the glyphs float about.
   * @default 0.4
   */
  sway?: number;
  /**
   * neon: how long a streak each glyph leaves.
   * @default 0.3
   */
  trails?: number;
  /**
   * neon: how often a glyph turns into another.
   * @default 0.5
   */
  change?: number;
  /**
   * letters: how often a letter turns into another.
   * @default 0.5
   */
  changeRate?: number;
  /**
   * letters: one letter fades into the next rather than snapping.
   * @default true
   */
  smooth?: boolean;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * The field answers the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * How far around the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * How much the glyphs near the pointer change.
   * @default 0.6
   */
  pointerScramble?: number;
  /**
   * A click sends a disturbance through the field.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * terminal, letters: a click tears through the rows, lights a ring that settles, or bursts the glyphs apart.
   * @default "tear"
   */
  clickStyle?: "tear" | "settle" | "burst";
  /**
   * A short word the glyphs gather to spell, up to 12 characters.
   * @default ""
   */
  text?: string;
  /**
   * Where in the box the word is spelled.
   * @default "bottom"
   */
  textPlace?: "bottom" | "center" | "top";
  /**
   * The word: a theme colour, or any CSS colour.
   * @default "accent"
   */
  textColor?: ColorToken | CssColor;
  /**
   * How much the word waves.
   * @default 0.4
   */
  textWave?: number;
  /**
   * How far the word tilts toward the pointer.
   * @default 0.5
   */
  textTilt?: number;
  /**
   * How far the word's colours split.
   * @default 0.3
   */
  textFringe?: number;
  /**
   * It lights up when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /** How far the field is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the field takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type GlyphFieldLook = Required<
  Omit<
    GlyphFieldProps,
    | Exclude<keyof ComponentProps<"div">, "style" | "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const glyphFieldDefaults: GlyphFieldLook = {
  style: "terminal",
  quality: "medium",
  glyphs: "blocks",
  size: 11,
  density: 1,
  scale: 1,
  effect: "none",
  shape: "horizon",
  softness: 0.5,
  depth: 1,
  tilt: 14,
  roundScreen: 0.35,
  screenLines: 0.3,
  fringe: 0.3,
  vignette: 0.4,
  centerFade: 0,
  color: "chart-2",
  color2: "chart-4",
  color3: "chart-4",
  color4: "chart-3",
  color5: "chart-5",
  brightness: 1,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  glyphOpacity: 1,
  glowOpacity: 0.5,
  restOpacity: 0.35,
  glow: 0.6,
  afterglow: 0.5,
  depthBlur: 0.3,
  speed: 1,
  twinkle: 0.4,
  flow: 0.5,
  turn: 0.3,
  sway: 0.4,
  trails: 0.3,
  change: 0.5,
  changeRate: 0.5,
  smooth: true,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  pointerScramble: 0.6,
  clickEffect: true,
  clickStyle: "tear",
  text: "",
  textPlace: "bottom",
  textColor: "accent",
  textWave: 0.4,
  textTilt: 0.5,
  textFringe: 0.3,
  entrance: true,
  seed: 108,
};

/** How many of the colours each style uses. */
export const glyphFieldColorCount = { terminal: 3, gradient: 3, neon: 5, letters: 3, calm: 1 };

/** The colours in use, as CSS values: the style's own, then the word's. */
export const glyphFieldColors = (look: GlyphFieldLook): string[] =>
  [
    ...[look.color, look.color2, look.color3, look.color4, look.color5].slice(
      0,
      glyphFieldColorCount[look.style],
    ),
    look.textColor,
  ].map(tokenColor);

/** A still version of each style in its own colours, its glyphs as dots, without WebGL2. */
export const glyphFieldStill = (look: GlyphFieldLook): CSSProperties => {
  const [a = "", b = a, c = b, d = c, e = d] = glyphFieldColors(look);
  const pool = (color: string, share: number, at: string, size: string) =>
    `radial-gradient(ellipse ${size} at ${at}, color-mix(in oklab, ${color} ${share}%, transparent), transparent)`;
  const image = {
    terminal: [
      pool(c, 95, "26% 34%", "20% 24%"),
      pool(b, 80, "72% 68%", "26% 30%"),
      pool(a, 100, "30% 38%", "38% 44%"),
      pool(a, 90, "74% 66%", "36% 40%"),
      pool(a, 22, "50% 50%", "100% 100%"),
    ],
    gradient: [
      pool("var(--background)", 60, "50% 104%", "26% 22%"),
      pool(a, 100, "50% 100%", "44% 36%"),
      pool(b, 90, "50% 104%", "68% 62%"),
      pool(c, 70, "50% 108%", "92% 92%"),
    ],
    neon: [
      pool(a, 90, "22% 30%", "24% 30%"),
      pool(b, 85, "74% 24%", "24% 28%"),
      pool(c, 85, "62% 76%", "28% 32%"),
      pool(d, 85, "30% 78%", "24% 28%"),
      pool(e, 80, "90% 60%", "20% 30%"),
    ],
    letters: [
      pool(c, 80, "76% 30%", "20% 26%"),
      pool(b, 85, "26% 60%", "32% 36%"),
      pool(a, 45, "50% 50%", "120% 120%"),
    ],
    calm: [pool(a, 60, "30% 40%", "60% 70%"), pool(a, 45, "70% 60%", "70% 80%")],
  }[look.style];
  const step = `${Math.round((look.size * 1.2) / look.density)}px`;
  const dots = "radial-gradient(circle, black 30%, transparent 38%)";
  return {
    background: image.join(", "),
    opacity: look.opacity,
    maskImage: dots,
    maskSize: `${step} ${step}`,
  };
};
