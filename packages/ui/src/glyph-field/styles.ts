import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const glyphFieldStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none font-mono",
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
    | "monsoon-code"
    | "palm-leaf"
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
   * `blocks`, `dots`, `letters`, or your own characters, from the lightest to the heaviest.
   * @default "blocks"
   */
  glyphs?: string;
  /**
   * How large a glyph is, in px.
   * @default 24
   */
  size?: number;
  /**
   * How close together the glyphs are.
   * @default 1
   */
  density?: number;
  /**
   * letters: how far apart the rows and columns stand.
   * @default 1
   */
  spacing?: number;
  /**
   * How large the shapes of light are.
   * @default 1
   */
  scale?: number;
  /**
   * terminal: how strongly the lit shapes churn.
   * @default 0.5
   */
  swirl?: number;
  /**
   * `glitch` shifts bands of glyphs sideways now and then, never more than 3 times a second.
   * @default "none"
   */
  effect?: "none" | "glitch";
  /**
   * terminal: how often a band of the screen slips sideways, at most 3 times a second.
   * @default 0.2
   */
  faults?: number;
  /**
   * terminal: how far a band slips.
   * @default 0.3
   */
  faultShift?: number;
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
   * neon: how far the cloud is tipped toward you, in degrees.
   * @default 14
   */
  tilt?: number;
  /**
   * neon: how far the cloud is turned in its own plane, in degrees.
   * @default 0
   */
  roll?: number;
  /**
   * neon: how wide the view into the cloud is, in degrees. Wider brings the near glyphs closer.
   * @default 60
   */
  viewAngle?: number;
  /**
   * neon: how much glyphs blur toward the box's edges.
   * @default 0.5
   */
  edgeBlur?: number;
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
   * The second colour, for dimmer glyphs, or for brighter ones with `letters` and `terminal`. `transparent` leaves it out.
   * @default "transparent"
   */
  color2?: "transparent" | "faint-foreground" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` for none.
   * @default "transparent"
   */
  color3?: "transparent" | "faint-foreground" | ColorToken | CssColor;
  /**
   * neon: the fourth colour, or `transparent` for none.
   * @default "transparent"
   */
  color4?: "transparent" | "faint-foreground" | ColorToken | CssColor;
  /**
   * neon: the fifth colour, or `transparent` for none.
   * @default "transparent"
   */
  color5?: "transparent" | "faint-foreground" | ColorToken | CssColor;
  /**
   * letters: the letters at rest.
   * @default "faint-foreground"
   */
  restColor?: "faint-foreground" | ColorToken | CssColor;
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
   * @default 0.8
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
   * neon: how long a soft streak each glyph leaves.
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
   * terminal: how much light the pointer leaves on the screen.
   * @default 0.6
   */
  pointerHeat?: number;
  /**
   * A click sends a disturbance through the field.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * terminal, gradient, letters: a click tears through the rows, lights a pool that settles, bursts the glyphs apart, or sends out a ring.
   * @default "tear"
   */
  clickStyle?: "tear" | "settle" | "burst" | "ring";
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
   * How large the word is. At 1 it is over half the box wide.
   * @default 1
   */
  textSize?: number;
  /**
   * How solid the block behind each of its glyphs is.
   * @default 0.8
   */
  textBlocks?: number;
  /**
   * The start of the word: a theme colour, or any CSS colour.
   * @default "accent"
   */
  textColor?: ColorToken | CssColor;
  /**
   * The middle of the word, or `transparent` for the same colour.
   * @default "transparent"
   */
  textColor2?: "transparent" | ColorToken | CssColor;
  /**
   * The end of the word, or `transparent` for the same colour.
   * @default "transparent"
   */
  textColor3?: "transparent" | ColorToken | CssColor;
  /**
   * How much the word waves.
   * @default 0.4
   */
  textWave?: number;
  /**
   * How fast the wave runs along the word.
   * @default 1
   */
  textWaveSpeed?: number;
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
   * How far the word's hue turns near the pointer and where a click passes.
   * @default 0.4
   */
  textHue?: number;
  /**
   * The word sways gently when nothing touches it.
   * @default true
   */
  textSway?: boolean;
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
  size: 24,
  density: 1,
  spacing: 1,
  scale: 1,
  swirl: 0.5,
  effect: "none",
  faults: 0.2,
  faultShift: 0.3,
  shape: "horizon",
  softness: 0.5,
  depth: 1,
  tilt: 14,
  roll: 0,
  viewAngle: 60,
  edgeBlur: 0.5,
  roundScreen: 0.35,
  screenLines: 0.3,
  fringe: 0.3,
  vignette: 0.4,
  centerFade: 0,
  color: "chart-2",
  color2: "transparent",
  color3: "transparent",
  color4: "transparent",
  color5: "transparent",
  restColor: "faint-foreground",
  brightness: 1,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  glyphOpacity: 1,
  glowOpacity: 0.8,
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
  pointerHeat: 0.6,
  clickEffect: true,
  clickStyle: "tear",
  text: "",
  textPlace: "bottom",
  textSize: 1,
  textBlocks: 0.8,
  textColor: "accent",
  textColor2: "transparent",
  textColor3: "transparent",
  textWave: 0.4,
  textWaveSpeed: 1,
  textTilt: 0.5,
  textFringe: 0.3,
  textHue: 0.4,
  textSway: true,
  entrance: true,
  seed: 108,
};

/** How many of the colours each style uses. */
export const glyphFieldColorCount = { terminal: 3, gradient: 3, neon: 5, letters: 3, calm: 1 };

/** The colours in use, as CSS values: the style's own, then the word's. */
export const glyphFieldColors = (look: GlyphFieldLook): string[] =>
  [
    ...[look.color, look.color2, look.color3, look.color4, look.color5]
      .slice(0, glyphFieldColorCount[look.style])
      .filter((color) => color !== "transparent"),
    look.textColor,
  ].map(tokenColor);

/** A still version of each style in its own colours, its glyphs as dots, without WebGL2. */
export const glyphFieldStill = (look: GlyphFieldLook): CSSProperties => {
  const [a = "", b = a, c = b] = glyphFieldColors(look).slice(0, -1);
  // Each pool of light: its colour, strength, place and size.
  const pools: Record<
    GlyphFieldLook["style"],
    readonly (readonly [string, number, string, string])[]
  > = {
    terminal: [
      [a, 100, "28% 34%", "30% 34%"],
      [a, 90, "74% 68%", "34% 38%"],
    ],
    gradient: [
      [a, 100, "50% 100%", "44% 36%"],
      [b, 90, "50% 104%", "68% 62%"],
      [c, 70, "50% 108%", "92% 92%"],
    ],
    neon: [
      [a, 90, "30% 34%", "30% 36%"],
      [b, 85, "72% 34%", "30% 34%"],
      [c, 85, "50% 74%", "34% 34%"],
    ],
    letters: [
      [a, 85, "70% 30%", "30% 12%"],
      [b, 85, "26% 60%", "34% 10%"],
      [tokenColor(look.restColor), 40, "50% 50%", "150% 150%"],
    ],
    calm: [[a, 55, "40% 45%", "90% 90%"]],
  };
  const step = `${Math.round((look.size * 1.2) / look.density)}px`;
  const dots = "radial-gradient(circle, black 30%, transparent 38%)";
  return {
    background: pools[look.style]
      .map(
        ([color, share, at, size]) =>
          `radial-gradient(ellipse ${size} at ${at}, color-mix(in oklab, ${color} ${share}%, transparent), transparent)`,
      )
      .join(", "),
    opacity: look.opacity,
    maskImage: dots,
    maskSize: `${step} ${step}`,
  };
};
