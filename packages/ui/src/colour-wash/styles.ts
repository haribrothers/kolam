import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const colourWashStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface ColourWashProps extends Omit<ComponentProps<"div">, "style"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "sindoor-silk"
   */
  preset?:
    | "sindoor-silk"
    | "holi-morning"
    | "rangoli-pools"
    | "lotus-pond"
    | "lamp-oil"
    | "ink-drops"
    | "silk-blinds"
    | "temple-steps";
  /**
   * One folded gradient, soft pools or solid drops, or slats lit by one light.
   * @default "flow"
   */
  style?: "flow" | "pools" | "blinds";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * The gradient runs across the box, or outward from a corner.
   * @default "linear"
   */
  type?: "linear" | "radial";
  /**
   * Soft pools that mix like light, or solid drops that merge and snap apart.
   * @default "soft"
   */
  blend?: "soft" | "gooey";
  /**
   * Which way the gradient runs, or how far the slats lean, in degrees.
   * @default 45
   */
  angle?: number;
  /**
   * How many times the colours repeat.
   * @default 1
   */
  bands?: number;
  /**
   * How softly one colour runs into the next.
   * @default 0.7
   */
  softness?: number;
  /**
   * How far the gradient is folded.
   * @default 0.5
   */
  fold?: number;
  /**
   * How large the folds are.
   * @default 1
   */
  scale?: number;
  /**
   * How many pools there are, or half as many as the drops.
   * @default 6
   */
  count?: number;
  /**
   * How large the pools or drops are.
   * @default 1
   */
  size?: number;
  /**
   * How far from the middle they go.
   * @default 0.5
   */
  reach?: number;
  /**
   * How far apart two drops still hold on to each other.
   * @default 0.5
   */
  stickiness?: number;
  /**
   * How much a drop stretches as it moves.
   * @default 0.5
   */
  stretch?: number;
  /**
   * How much a drop shakes when it lets go.
   * @default 0.5
   */
  wobble?: number;
  /**
   * Draws the drops as one line, or with rings round them like a map.
   * @default "none"
   */
  outline?: "none" | "line" | "rings";
  /**
   * How thick the outline is, in px.
   * @default 2
   */
  lineWidth?: number;
  /**
   * How many rings are round the drops.
   * @default 4
   */
  ringCount?: number;
  /**
   * How many slats there are.
   * @default 16
   */
  slats?: number;
  /**
   * The least width of a slat, in px. A narrow box has fewer.
   * @default 24
   */
  minSlatWidth?: number;
  /**
   * The side of each slat that catches the light.
   * @default "left"
   */
  litEdge?: "left" | "right";
  /**
   * How dark each slat falls toward the next.
   * @default 0.5
   */
  relief?: number;
  /**
   * How far the row turns away from the view.
   * @default 0
   */
  recede?: number;
  /**
   * How much the slats curve.
   * @default 0.15
   */
  bend?: number;
  /**
   * The right half is the left half, mirrored.
   * @default false
   */
  mirror?: boolean;
  /**
   * Its first colour: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color1?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` for none.
   * @default "chart-4"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` for none.
   * @default "transparent"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * The fourth colour, or `transparent` for none.
   * @default "transparent"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * The fifth colour, or `transparent` for none.
   * @default "transparent"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * The colour of the drop that follows the pointer.
   * @default "accent"
   */
  pointerColor?: ColorToken | CssColor;
  /**
   * The colour of the light on the slats.
   * @default "foreground"
   */
  lightColor?: ColorToken | CssColor;
  /**
   * How strong the colours are.
   * @default 1
   */
  strength?: number;
  /**
   * How far apart its lights and darks are.
   * @default 1
   */
  contrast?: number;
  /**
   * How rich the colours are. At 0 it is grey.
   * @default 1
   */
  saturation?: number;
  /**
   * How brightly the folds catch the light.
   * @default 0.3
   */
  satin?: number;
  /**
   * How much of the box the light covers.
   * @default 0.5
   */
  lightSize?: number;
  /**
   * How softly the light ends.
   * @default 0.5
   */
  lightSoftness?: number;
  /**
   * How bright the lit edges are.
   * @default 0.5
   */
  shine?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.3
   */
  glow?: number;
  /**
   * A fine film grain over it.
   * @default 0.3
   */
  grain?: number;
  /**
   * How large a speck of the grain is, in px.
   * @default 1
   */
  grainSize?: number;
  /**
   * The grain shimmers like film. Off, it stays still.
   * @default true
   */
  grainMoves?: boolean;
  /**
   * How far it fades out toward the edges of the box.
   * @default 0
   */
  edgeFade?: number;
  /**
   * How solid it is.
   * @default 1
   */
  opacity?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * They drift about, go round the middle, or rise and come in again below.
   * @default "drift"
   */
  motion?: "drift" | "orbit" | "rise";
  /**
   * How far the slats turn by themselves.
   * @default 0.3
   */
  sway?: number;
  /**
   * How fast the colours move from slat to slat.
   * @default 0.2
   */
  colorSpeed?: number;
  /**
   * What the light does when the pointer leaves: it wanders, goes to the middle, or stays where it is.
   * @default "wander"
   */
  idleLight?: "wander" | "center" | "stay";
  /**
   * It answers the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How strongly it answers the pointer.
   * @default 1
   */
  pointerPull?: number;
  /**
   * How far from the pointer it answers, or the size of the drop that follows it.
   * @default 1
   */
  pointerSize?: number;
  /**
   * How quickly it catches up with the pointer.
   * @default 0.5
   */
  catchUp?: number;
  /**
   * How far the slats turn toward the pointer.
   * @default 0.5
   */
  slatTurn?: number;
  /**
   * A click or a tap sends a movement through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It comes in when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /** How far the colours are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the colours take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type ColourWashLook = Required<
  Omit<
    ColourWashProps,
    | Exclude<keyof ComponentProps<"div">, "style">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const colourWashDefaults: ColourWashLook = {
  style: "flow",
  quality: "medium",
  type: "linear",
  blend: "soft",
  angle: 45,
  bands: 1,
  softness: 0.7,
  fold: 0.5,
  scale: 1,
  count: 6,
  size: 1,
  reach: 0.5,
  stickiness: 0.5,
  stretch: 0.5,
  wobble: 0.5,
  outline: "none",
  lineWidth: 2,
  ringCount: 4,
  slats: 16,
  minSlatWidth: 24,
  litEdge: "left",
  relief: 0.5,
  recede: 0,
  bend: 0.15,
  mirror: false,
  color1: "accent",
  color2: "chart-4",
  color3: "transparent",
  color4: "transparent",
  color5: "transparent",
  pointerColor: "accent",
  lightColor: "foreground",
  strength: 1,
  contrast: 1,
  saturation: 1,
  satin: 0.3,
  lightSize: 0.5,
  lightSoftness: 0.5,
  shine: 0.5,
  glow: 0.3,
  grain: 0.3,
  grainSize: 1,
  grainMoves: true,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  motion: "drift",
  sway: 0.3,
  colorSpeed: 0.2,
  idleLight: "wander",
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  catchUp: 0.5,
  slatTurn: 0.5,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. After them comes the light's, or the pointer's drop's. */
export const colourWashColors = (look: ColourWashLook): string[] => [
  ...[look.color1, look.color2, look.color3, look.color4, look.color5]
    .filter((color) => color !== "transparent")
    .map(tokenColor),
  ...(look.style === "blinds" ? [tokenColor(look.lightColor)] : []),
  ...(look.style === "pools" ? [tokenColor(look.pointerColor)] : []),
];

/** Where the still version's pools are, and how large: across, down and radius in percent. */
const places = [
  [22, 28, 34],
  [78, 24, 30],
  [56, 80, 36],
  [12, 88, 24],
  [94, 74, 26],
] as const;

/** A still version of each style in its own colours, as CSS gradients, without WebGL2. */
export const colourWashStill = (look: ColourWashLook): CSSProperties => {
  const [first = "", ...others] = colourWashColors(look);
  const colors = [first, ...(look.style === "flow" ? others : others.slice(0, -1))];
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const opacity = look.opacity * look.strength;
  if (look.style === "flow") {
    const stops = colors.map((color, i) => `${color} ${46 + (40 * i) / colors.length}%`);
    return {
      opacity,
      backgroundImage: `linear-gradient(${90 - look.angle}deg, var(--background) 12%, color-mix(in oklab, ${first} 45%, var(--background)) 28%, ${stops.join(", ")}, color-mix(in oklab, ${colors.at(-1)} 35%, var(--foreground)))`,
    };
  }
  if (look.style === "pools") {
    const solid = look.blend === "gooey";
    return {
      opacity,
      backgroundImage: places
        .map(([x, y, r], i) => {
          const color = colors[i % colors.length] ?? first;
          return solid
            ? `radial-gradient(circle ${r * 0.35}vmin at ${x}% ${y}%, ${color} 98%, transparent)`
            : `radial-gradient(${r}% ${r * 1.5}% at ${x}% ${y}%, ${ink(color, 85)}, transparent)`;
        })
        .join(", "),
    };
  }
  const slat = 100 / look.slats;
  const side = look.litEdge === "left" ? 90 : -90;
  return {
    opacity,
    backgroundImage: `linear-gradient(90deg, ${colors.length > 1 ? colors.join(", ") : `${first}, ${first}`})`,
    maskImage: `repeating-linear-gradient(${side + look.angle}deg, black, transparent ${slat * 0.9}%, transparent ${slat}%), radial-gradient(ellipse ${look.lightSize * 60}% ${look.lightSize * 100}% at 50% 50%, black 30%, transparent)`,
    maskComposite: "intersect",
  };
};
