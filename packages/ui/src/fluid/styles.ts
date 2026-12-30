import type { ComponentProps, CSSProperties, Ref } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

/** The box, and a way to splash it: at a point in px from its top left corner, or the middle. */
export type FluidHandle = HTMLDivElement & {
  splash(point?: { x: number; y: number }): void;
};

export const fluidStyles = tv({
  slots: {
    root: "isolate overflow-hidden",
    layer: "pointer-events-none! absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0 [container-type:size]",
    drawing: "absolute inset-0 size-full",
  },
  variants: {
    area: {
      section: { root: "relative" },
      page: { root: "pointer-events-none fixed inset-0 -z-10 *:pointer-events-auto" },
    },
  },
  defaultVariants: { area: "section" },
});

export interface FluidProps extends Omit<ComponentProps<"div">, "ref"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own. Left out, a
   * look takes the preset made for it.
   * @default "lotus-pond"
   */
  preset?:
    | "lotus-pond"
    | "lamp-oil"
    | "silver-vessel"
    | "lodestone"
    | "summer-road"
    | "temple-tank"
    | "holi";
  /** What fills the box: glowing liquid, molten threads, liquid metal, magnetic spikes, waves of heat, or a rangoli on water. */
  look?: "ether" | "molten" | "chrome" | "ferro" | "heat" | "rangoli";
  /** The most detail it is drawn in. A computer that can't keep up draws less. */
  quality?: "medium" | "low" | "high";
  /** Fills its own box, or the whole window behind the page, where clicks pass through it. */
  area?: "section" | "page";
  /** molten, ferro: how large the pattern is. */
  scale?: number;
  /** molten, chrome: how many times the shape folds into smaller ones: 1 to 8. */
  detail?: number;
  /** molten: how thick the threads are. */
  threadWidth?: number;
  /** molten: turns the threads, in degrees. */
  angle?: number;
  /** molten: moves the pattern sideways, in box heights. */
  offsetX?: number;
  /** molten: moves the pattern down, in box heights. */
  offsetY?: number;
  /** chrome: how often the metal folds across the box. */
  foldX?: number;
  /** chrome: how often it folds down the box. */
  foldY?: number;
  /** chrome: how broad each ribbon is. */
  ribbonWidth?: number;
  /** chrome: how deep the folds are. */
  depth?: number;
  /** ferro: how tall the spikes stand. */
  spikeHeight?: number;
  /** ferro: how pointed the spikes are. heat: how crisp the front of each arc is. */
  sharpness?: number;
  /** ferro: how far the surface leans away, in degrees. heat: turns the arcs. */
  tilt?: number;
  /** heat: where the arcs rise from. */
  source?: "bottom" | "top" | "left" | "right" | "center";
  /** heat: how far apart the arcs are. */
  spacing?: number;
  /** heat: how far round each arc reaches: at 1 they close into rings. */
  spread?: number;
  /** heat: how much wider than tall the arcs are. */
  stretch?: number;
  /** heat: how much warmth stays between the arcs. */
  fill?: number;
  /** The first colour: a theme colour, or any CSS colour. ferro: the main light. heat: the coolest. */
  color1?: ColorToken | CssColor;
  /** The second colour. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** heat: the fourth colour. */
  color4?: ColorToken | CssColor;
  /** heat: the hottest colour. */
  color5?: ColorToken | CssColor;
  /** molten: the glow right round each white-hot core. */
  coreColor?: ColorToken | CssColor;
  /** What is painted behind the fluid. */
  ground?: "transparent" | ColorToken | CssColor;
  /** ether, rangoli: colours by how fast it flows, keeps each powder its own colour, moves the colours round, or spreads them over the whole wheel. */
  colorUse?: "speed" | "order" | "shift" | "rainbow";
  /** molten, heat: keeps the colours as they are, or leans them to the hot or the cool end. */
  warmth?: "even" | "hot" | "cool";
  /** How bright it is. */
  brightness?: number;
  /** How grainy it is. rangoli: how coarse the powder is. */
  grain?: number;
  /** How far it fades out toward the edges of the box. */
  edgeFade?: number;
  /** How solid the whole drawing is. */
  opacity?: number;
  /** ether, molten, rangoli: how much it glows. */
  glow?: number;
  /** ether, rangoli: how much light and shade the surface has. */
  shading?: number;
  /** molten, heat: how much soft light hangs round it. */
  haze?: number;
  /** chrome: a mirror at 0, brushed metal at 1. */
  roughness?: number;
  /** chrome: how far the reflections turn toward the pointer. */
  lightTurn?: number;
  /** heat: how much the air trembles. */
  shimmer?: number;
  /** How fast everything moves. */
  speed?: number;
  /** chrome: how fast the ribbons stream. */
  flow?: number;
  /** molten, ferro: how unsettled it is. */
  turbulence?: number;
  /** ether, molten, rangoli: how tightly it curls. */
  swirl?: number;
  /** ether, rangoli: how thick the liquid is: 0 thin, 1 like oil. */
  thickness?: number;
  /** ether, rangoli: how long the colour and the movement last. */
  persistence?: number;
  /** ether, molten, rangoli: where it slowly drifts. */
  drift?: "around" | "down" | "up" | "left" | "right" | "none";
  /** ether, rangoli: how fast it drifts. */
  driftSpeed?: number;
  /** ether, rangoli: the liquid stirs itself. */
  autoStir?: boolean;
  /** ether, rangoli: how hard it stirs itself. */
  autoStrength?: number;
  /** ether, rangoli: it turns back at the edges rather than flowing through them. */
  bounceEdges?: boolean;
  /** ferro: how much the spikes spring as they rise and settle. */
  bounce?: number;
  /** ferro: where the swells roll. */
  flowTo?: "down" | "up" | "left" | "right" | "none";
  /** Holds it where it is. */
  paused?: boolean;
  /** The pointer moves it. */
  followPointer?: boolean;
  /** How strongly it answers the pointer. */
  pointerPull?: number;
  /** How far around the pointer it answers. */
  pointerSize?: number;
  /** ether, rangoli: how hard the pointer pushes. */
  force?: number;
  /** ether, rangoli: how long the push goes on after the pointer. */
  momentum?: number;
  /** ether, rangoli: the pointer leaves colour behind. */
  addPowder?: boolean;
  /** ferro: how tall a crown the pointer raises. */
  magnetism?: number;
  /** ferro: how long the crown takes to catch up with the pointer, in seconds. */
  catchUp?: number;
  /** A click splashes it. */
  clickSplash?: boolean;
  /** How far a splash reaches. */
  splashSize?: number;
  /** chrome: how high a click's ripples are. */
  rippleStrength?: number;
  /** chrome: how wide a click's ripples are. */
  rippleSize?: number;
  /** ether, rangoli: already flowing, as a rangoli the water carries away, or opening from the middle. */
  start?: "none" | "rangoli" | "bloom";
  /** molten, chrome, ferro, heat: it comes in when it first shows, rather than being there. */
  entrance?: boolean;
  /** Picks the arrangement. The same seed always gives the same one. */
  seed?: number;
  /** The box, with `splash(point?)` to splash it from a button. */
  ref?: Ref<FluidHandle>;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the fluid takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type FluidLook = Required<
  Omit<
    FluidProps,
    | keyof ComponentProps<"div">
    | "preset"
    | "area"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** The colours a look draws in, as CSS values. */
export const fluidColors = (look: FluidLook): string[] =>
  [look.color1, look.color2, look.color3]
    .concat(
      look.look === "heat"
        ? [look.color4, look.color5]
        : look.look === "molten"
          ? look.coreColor
          : [],
    )
    .map(tokenColor);

/** Where a sweep of heat starts, for the still version. */
const sources = { bottom: "50% 105%", top: "50% -5%", left: "-3% 50%", right: "103% 50%" };

/** A still version of each look in its own colours, for a browser that can't draw it. */
export const fluidStill = (look: FluidLook): CSSProperties => {
  const [a = "", b = "", c = "", d = "", e = ""] = fluidColors(look);
  const part = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const pool = (color: string, share: number, at: string, size: string) =>
    `radial-gradient(ellipse ${size} at ${at}, ${part(color, share)}, transparent)`;
  const thread = (color: string, share: number, shape: string) =>
    `radial-gradient(ellipse ${shape}, transparent 99.4%, ${part(color, share)} 99.7%, transparent)`;
  const from = look.source === "center" ? "50% 50%" : sources[look.source];
  const image = {
    ether: [
      pool(c, 70, "68% 30%", "22cqw 30cqh"),
      pool(b, 65, "30% 62%", "34cqw 46cqh"),
      pool(b, 45, "84% 78%", "30cqw 40cqh"),
      pool(a, 55, "50% 45%", "70cqw 80cqh"),
    ],
    molten: [
      thread(d, 80, "70cqw 95cqh at 12% 118%"),
      thread(b, 50, "74cqw 88cqh at 14% 124%"),
      thread(a, 45, "60cqw 120cqh at 96% -30%"),
    ],
    chrome: [
      `repeating-linear-gradient(112deg, ${part("var(--foreground)", 12)} 0 18cqw, ${part("var(--foreground)", 90)} 19cqw, ${part(a, 60)} 28cqw, ${part(b, 40)} 34cqw, ${part(c, 12)} 46cqw)`,
    ],
    ferro: [
      `radial-gradient(circle at 50% 35%, ${part(a, 85)} 0 6%, ${part(b, 40)} 22%, transparent 60%) 0 0 / 9cqw 7cqw`,
      `radial-gradient(circle at 50% 35%, ${part(c, 70)} 0 5%, transparent 55%) 4.5cqw 3.5cqw / 9cqw 7cqw`,
      `linear-gradient(${part("var(--foreground)", 30)}, ${part("var(--foreground)", 75)})`,
    ],
    heat: [
      `repeating-radial-gradient(ellipse 90cqw 100cqh at ${from}, transparent 0 8%, ${part(a, 60)} 10%, ${part(b, 80)} 11.5%, ${part(c, 90)} 13%, ${part(d, 95)} 14.5%, ${part(e, 95)} 16%, ${part(b, 80)} 17.5%, transparent 18.5% 22%)`,
    ],
    rangoli: [
      pool(a, 14, "38% 42%", "45cqw 50cqh"),
      pool(b, 14, "50% 58%", "45cqw 50cqh"),
      pool(c, 14, "62% 50%", "45cqw 50cqh"),
    ],
  }[look.look];
  return { background: image.join(", ") };
};
