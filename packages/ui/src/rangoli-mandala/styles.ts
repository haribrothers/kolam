import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const rangoliMandalaKeyframes =
  "@keyframes kolam-mandala{to{transform:rotate(var(--k-turn))}}";

export const rangoliMandalaStyles = tv({
  slots: {
    root: "group/rangoli-mandala relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10 [container-type:size]",
    drawing:
      "absolute top-1/2 left-1/2 size-[calc(100cqmin*var(--k-size))] max-w-none -translate-x-1/2 -translate-y-1/2 overflow-visible",
    ring: [
      "animate-[kolam-mandala_calc(var(--duration-ambient)/var(--k-speed))_linear_infinite]",
      "group-data-paused/rangoli-mandala:[animation-play-state:paused]",
      "group-data-still/rangoli-mandala:animate-none motion-reduce:animate-none",
    ],
  },
});

export interface RangoliMandalaProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "onam-flowers"
   */
  preset?: "onam-flowers" | "marigold-ring" | "mango-leaves" | "chalk-circle" | "peacock-court";
  /** How many rings of petals there are. */
  rings?: number;
  /** How many petals the second ring has; the middle has half as many, and wider rings more. */
  petals?: number;
  /** Pointed lotus petals, round marigold ones, or slim leaves. */
  shape?: "lotus" | "round" | "leaf";
  /** Petals filled with powder, or drawn as lines only. */
  finish?: "powder" | "lines";
  /** Its width against the box's shorter side. Over 1 it runs past the edges. */
  size?: number;
  /** The petals' main colour: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The second colour it runs into. */
  color2?: ColorToken | CssColor;
  /** The third colour. */
  color3?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;
  /** How fast the rings turn: at 1 each moves on by two petals every --duration-ambient. */
  speed?: number;

  /** How far the rings are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the rings take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type RangoliMandalaLook = Required<
  Pick<
    RangoliMandalaProps,
    | "rings"
    | "petals"
    | "shape"
    | "finish"
    | "size"
    | "color"
    | "color2"
    | "color3"
    | "strength"
    | "speed"
  >
>;

/** One ring: its petals, the smaller ones inside them, and the dots between, as SVG paths. */
export interface MandalaRing {
  petals: string;
  hearts: string;
  dots: string;
  /** Which of the three colours each of those is. */
  colors: [number, number, number];
  /** How far it turns before it looks the same again, in degrees; below 0 the other way. */
  turn: number;
}

/** A petal from radius `a` to `b`, pointing along `angle` and `wide` from its middle to each side. */
const petal = (
  shape: RangoliMandalaLook["shape"],
  a: number,
  b: number,
  angle: number,
  wide: number,
) => {
  const deep = b - a;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  // A point some way along the petal and some way across it.
  const p = (along: number, across: number) => {
    const [up, out] = [a + deep * along, wide * across];
    return `${(sin * up + cos * out).toFixed(2)} ${(sin * out - cos * up).toFixed(2)}`;
  };
  if (shape === "round")
    return `M${p(0, 0)}C${p(0.1, -0.9)} ${p(0.6, -1.5)} ${p(0.9, -0.66)}Q${p(1.08, -0.4)} ${p(0.96, 0)}Q${p(1.08, 0.4)} ${p(0.9, 0.66)}C${p(0.6, 1.5)} ${p(0.1, 0.9)} ${p(0, 0)}Z`;
  // A lotus petal swells low and ends in a drawn-out point; a leaf is the same at both ends.
  const [low, high, tip] = shape === "leaf" ? [0.3, 0.7, 1.25] : [0.14, 0.66, 1.2];
  return `M${p(0, 0)}C${p(low, -1.4)} ${p(high, -tip)} ${p(1, 0)}C${p(high, tip)} ${p(low, 1.4)} ${p(0, 0)}Z`;
};

const dot = (radius: number, angle: number, size: number) => {
  const [x, y] = [Math.sin(angle) * radius, -Math.cos(angle) * radius];
  return `M${(x - size).toFixed(2)} ${y.toFixed(2)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0`;
};

/** The rings from the middle out, in a square 200 wide with its centre at 0. */
export const mandalaRings = ({
  rings,
  petals,
  shape,
}: Pick<RangoliMandalaLook, "rings" | "petals" | "shape">): MandalaRing[] =>
  Array.from({ length: Math.round(rings) }, (_, index) => {
    const edge = (ring: number) => 96 * (ring / rings) ** 0.9;
    const [a, b] = [index === 0 ? 2 : edge(index) * 1.02, edge(index + 1) * 0.99];
    // Wider rings have more petals, always in steps of half the middle's, so they line up.
    const step = Math.max(3, Math.round(petals / 2));
    const count = index === 0 ? step : step * Math.max(2, Math.round((index + 1) * 0.9));
    const half = Math.PI / count;
    const deep = b - a;
    const wide = Math.min(
      Math.tan(half) * (a + deep * 0.55) * 0.92,
      deep * (shape === "leaf" ? 0.3 : 0.5),
    );
    const size = Math.round(Math.min(deep * 0.09, half * b * 0.2) * 100) / 100;
    const each = (draw: (angle: number) => string, shift = 0) =>
      Array.from({ length: count }, (_, place) => draw((place + shift) * half * 2)).join("");
    return {
      petals: each((angle) => petal(shape, a, b, angle, wide)),
      hearts: each((angle) => petal(shape, a + deep * 0.18, b - deep * 0.28, angle, wide * 0.5)),
      dots: each((angle) => dot(b - deep * 0.1, angle, size), 0.5),
      colors: [index % 3, (index + 1) % 3, (index + 2) % 3],
      turn: (index % 2 ? -1 : 1) * (360 / count) * 2,
    };
  });

/** How solid a petal, the petal inside it and its dots are, and its outline's width. */
export const mandalaInk = (finish: RangoliMandalaLook["finish"]) =>
  finish === "lines"
    ? { petals: 0, hearts: 0, dots: 0.9, line: 0.5 }
    : { petals: 0.5, hearts: 0.8, dots: 1, line: 0.35 };
