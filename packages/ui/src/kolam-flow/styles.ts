import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const kolamFlowStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface KolamFlowProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "river-of-lines"
   */
  preset?:
    | "river-of-lines"
    | "moonlit-tide"
    | "tied-knot"
    | "seven-strings"
    | "coir"
    | "pollu-drift"
    | "silver-filigree"
    | "quicksilver"
    | "jasmine-braid"
    | "temple-rope";
  // <props>
  /**
   * One folding sheet of hairlines, glowing threads that cross at one point, ribbons of fine dots, loose strokes of liquid light, or wound cords.
   * @default "lines"
   */
  style?: "lines" | "pinched" | "fibres" | "flux" | "twists";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * lines, pinched, twists: how many threads there are, or cords with `twists`. `pinched` draws 24 at most, and `twists` 8.
   * @default 90
   */
  count?: number;
  /**
   * fibres: how many ribbons there are.
   * @default 3
   */
  layers?: number;
  /**
   * fibres: how many rows each ribbon has.
   * @default 72
   */
  fibresEach?: number;
  /**
   * fibres: what a row is made of.
   * @default "dots"
   */
  fibre?: "dots" | "dashes" | "lines";
  /**
   * fibres: how close together the dots or dashes of a row are.
   * @default 1
   */
  dotDensity?: number;
  /**
   * How thick a thread is, in px. With `flux` it is how thick a stroke swells.
   * @default 1.25
   */
  lineWidth?: number;
  /**
   * How large the whole drawing is.
   * @default 1
   */
  scale?: number;
  /**
   * Which way it runs, in degrees.
   * @default -12
   */
  angle?: number;
  /**
   * lines: how soft the threads' edges are.
   * @default 0
   */
  softness?: number;
  /**
   * lines: how high the sheet's waves are.
   * @default 1
   */
  height?: number;
  /**
   * lines: how far apart the threads lie.
   * @default 1
   */
  gap?: number;
  /**
   * lines: how many times the sheet folds over itself.
   * @default 2.4
   */
  folds?: number;
  /**
   * lines: how far the sheet parts into three.
   * @default 0
   */
  split?: number;
  /**
   * lines: how far the threads stray from the sheet.
   * @default 0
   */
  fray?: number;
  /**
   * lines, pinched: how far the threads fade toward their ends.
   * @default 0.4
   */
  taper?: number;
  /**
   * pinched: how many points the threads cross at.
   * @default 1
   */
  crossings?: number;
  /**
   * pinched, fibres: how many waves run along the threads.
   * @default 1
   */
  waveCount?: number;
  /**
   * pinched: how tightly the threads are drawn together.
   * @default 0.5
   */
  pinch?: number;
  /**
   * pinched, fibres, twists: how far apart the threads, ribbons or cords open.
   * @default 1
   */
  spread?: number;
  /**
   * pinched: where along the box the threads cross.
   * @default 0.5
   */
  position?: number;
  /**
   * pinched, twists: how much nearer some threads are than others.
   * @default 1
   */
  depth?: number;
  /**
   * pinched: both sides mirror each other.
   * @default true
   */
  mirror?: boolean;
  /**
   * fibres, twists: how tightly a ribbon or a cord is wound.
   * @default 1
   */
  twist?: number;
  /**
   * fibres: how unevenly the rows end.
   * @default 0.3
   */
  cutEnds?: number;
  /**
   * fibres: how thick a ribbon is, rather than flat.
   * @default 0.4
   */
  volume?: number;
  /**
   * fibres: how far the ribbons run away from you.
   * @default 0.5
   */
  recede?: number;
  /**
   * flux: how much the strokes curl.
   * @default 1
   */
  turbulence?: number;
  /**
   * flux: how readily strokes join and break.
   * @default 0.5
   */
  fluidity?: number;
  /**
   * flux: how wide the coloured edge of a stroke is.
   * @default 1
   */
  edgeWidth?: number;
  /**
   * flux: how crisp the strokes' edges are.
   * @default 0.7
   */
  sharpness?: number;
  /**
   * The first colour: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` to leave it out.
   * @default "chart-5"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` for none.
   * @default "chart-3"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * pinched, fibres: the fourth colour, or `transparent` for none.
   * @default "transparent"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * pinched, fibres: the fifth colour, or `transparent` for none.
   * @default "transparent"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * fibres: the colours run from ribbon to ribbon, along each ribbon, or across it.
   * @default "depth"
   */
  blendColors?: "depth" | "along" | "across";
  /**
   * pinched: the colour the crossing burns in.
   * @default "foreground"
   */
  coreColor?: ColorToken | CssColor;
  /**
   * fibres: the colour of the bright folds.
   * @default "foreground"
   */
  foldColor?: ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
  /**
   * How much light spills from it.
   * @default 0.4
   */
  glow?: number;
  /**
   * pinched: how far the halo round each thread reaches.
   * @default 1
   */
  glowReach?: number;
  /**
   * fibres: how bright a ribbon is where it turns edge-on.
   * @default 1
   */
  foldLight?: number;
  /**
   * fibres: how much the ribbons out of focus blur.
   * @default 1
   */
  depthBlur?: number;
  /**
   * fibres: how deep in the picture is sharp, from the nearest at 0 to the farthest at 1.
   * @default 0.5
   */
  focus?: number;
  /**
   * fibres: how much fine dust floats about.
   * @default 0.5
   */
  dust?: number;
  /**
   * fibres: how much the dots and the dust glint.
   * @default 0.4
   */
  sparkle?: number;
  /**
   * flux: how much light runs along the strokes.
   * @default 0.4
   */
  shimmer?: number;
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
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * pinched: how far the threads sway.
   * @default 0.5
   */
  sway?: number;
  /**
   * fibres: how fast the ribbons turn.
   * @default 1
   */
  roll?: number;
  /**
   * fibres: how fast the dots run along, and which way.
   * @default 0.5
   */
  drift?: number;
  /**
   * pinched: how many lights run along the threads by themselves.
   * @default 0
   */
  pulses?: number;
  /**
   * flux: which way the strokes drift.
   * @default "down"
   */
  flowTo?: "down" | "up" | "left" | "right";
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * It answers the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * lines, fibres: the pointer steers the threads, parts them, or sharpens and lights those near it.
   * @default "steer"
   */
  pointerEffect?: "steer" | "part" | "focus";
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
   * flux: how slowly the strokes follow the pointer.
   * @default 0.3
   */
  pointerLag?: number;
  /**
   * A click sends light, a wave or a whirl through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It unfolds when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  // </props>
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far it takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type KolamFlowLook = Required<
  Omit<
    KolamFlowProps,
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
export const kolamFlowDefaults: KolamFlowLook = {
  // <defaults>
  style: "lines",
  quality: "medium",
  count: 90,
  layers: 3,
  fibresEach: 72,
  fibre: "dots",
  dotDensity: 1,
  lineWidth: 1.25,
  scale: 1,
  angle: -12,
  softness: 0,
  height: 1,
  gap: 1,
  folds: 2.4,
  split: 0,
  fray: 0,
  taper: 0.4,
  crossings: 1,
  waveCount: 1,
  pinch: 0.5,
  spread: 1,
  position: 0.5,
  depth: 1,
  mirror: true,
  twist: 1,
  cutEnds: 0.3,
  volume: 0.4,
  recede: 0.5,
  turbulence: 1,
  fluidity: 0.5,
  edgeWidth: 1,
  sharpness: 0.7,
  color: "accent",
  color2: "chart-5",
  color3: "chart-3",
  color4: "transparent",
  color5: "transparent",
  blendColors: "depth",
  coreColor: "foreground",
  foldColor: "foreground",
  brightness: 1,
  glow: 0.4,
  glowReach: 1,
  foldLight: 1,
  depthBlur: 1,
  focus: 0.5,
  dust: 0.5,
  sparkle: 0.4,
  shimmer: 0.4,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  sway: 0.5,
  roll: 1,
  drift: 0.5,
  pulses: 0,
  flowTo: "down",
  followPointer: true,
  pointerEffect: "steer",
  pointerPull: 1,
  pointerSize: 1,
  pointerLag: 0.3,
  clickEffect: true,
  entrance: true,
  seed: 108,
  // </defaults>
};

/** How many of the colours each style uses. */
export const kolamFlowColorCount = { lines: 3, pinched: 5, fibres: 5, flux: 3, twists: 3 };

/** The colours in use, as CSS values: those the threads run through, then the one that burns. */
export const kolamFlowColors = (look: KolamFlowLook): string[] =>
  [
    ...[look.color, look.color2, look.color3, look.color4, look.color5]
      .slice(0, kolamFlowColorCount[look.style])
      .filter((color) => color !== "transparent"),
    look.style === "pinched" ? look.coreColor : look.foldColor,
  ].map(tokenColor);

/** A still version of each style in its own colours, without WebGL2. */
export const kolamFlowStill = (look: KolamFlowLook): CSSProperties => {
  const colors = kolamFlowColors(look).slice(0, -1);
  const hue = (at: number) => colors[at % colors.length] ?? "";
  const fade = (at: number, share: number) =>
    `color-mix(in oklab, ${hue(at)} ${share}%, transparent)`;
  const wide = look.lineWidth;
  const turn = 90 + look.angle;
  // Half a thread's width each side of the line through the middle of its layer.
  const thread = (angle: number, at: number) =>
    `linear-gradient(${angle}deg, transparent calc(50% - ${wide * 4}px), ${fade(at, 25)} calc(50% - ${wide}px), ${hue(at)} 50%, ${fade(at, 25)} calc(50% + ${wide}px), transparent calc(50% + ${wide * 4}px))`;
  const wash = `linear-gradient(${turn}deg, ${[...colors, colors.at(-1)].join(", ")})`;
  const stills: Record<KolamFlowLook["style"], CSSProperties> = {
    lines: {
      background: wash,
      maskImage: `repeating-linear-gradient(${look.angle - 14}deg, black 0 ${wide}px, transparent ${wide + 0.5}px ${wide + 6 * look.gap}px), linear-gradient(${turn}deg, black 20%, transparent)`,
      maskComposite: "intersect",
    },
    pinched: {
      background: [
        `radial-gradient(circle, ${tokenColor(look.coreColor)}, transparent 6%)`,
        ...Array.from({ length: Math.min(look.count, 12) }, (_, i) =>
          thread(look.angle + (i / Math.max(1, Math.min(look.count, 12) - 1) - 0.5) * 60, i),
        ),
      ].join(", "),
    },
    fibres: {
      background: [0, 1, 2]
        .map(
          (i) =>
            `linear-gradient(${look.angle + i * 12}deg, transparent ${18 + i * 22}%, ${fade(i, 85)} ${30 + i * 22}%, transparent ${36 + i * 22}%)`,
        )
        .join(", "),
      maskImage: "radial-gradient(circle, black 35%, transparent 45%)",
      maskSize: "5px 5px",
    },
    flux: {
      background: [
        ["20% 40%", 26],
        ["72% 20%", 18],
        ["60% 90%", 34],
        ["95% 60%", 22],
      ]
        .map(
          ([place, size], i) =>
            `radial-gradient(circle at ${place}, transparent ${Number(size) - 1}%, ${hue(i)} ${size}%, transparent ${Number(size) + 1}%)`,
        )
        .join(", "),
      maskImage: "conic-gradient(black 20%, transparent 45%, black 70%, transparent)",
    },
    twists: {
      background: `repeating-linear-gradient(${turn - 60}deg, ${[0, 1, 2].map((i) => `${fade(i, 35)} ${i * 60}px, ${hue(i)} ${i * 60 + 30}px, ${fade(i, 35)} ${i * 60 + 60}px`).join(", ")})`,
      maskImage: `repeating-linear-gradient(${look.angle}deg, transparent 0 10%, black 11% 22%, transparent 23% 33%)`,
    },
  };
  return { ...stills[look.style], opacity: look.opacity };
};
