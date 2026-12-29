import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const powderDriftStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
    bowl: "absolute inset-1.5 rounded-card outline-none focus-visible:shadow-focus-ring",
    shake: "absolute start-4 bottom-4 z-10",
  },
  variants: {
    bowl: { true: { root: "touch-none select-none" } },
  },
});

/** `style` names the specks' look here, so the box takes its inline styles from a class instead. */
export interface PowderDriftProps extends Omit<ComponentProps<"div">, "style"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "kolam-powder"
   */
  preset?:
    | "kolam-powder"
    | "marigold"
    | "night-sky"
    | "diya-sparks"
    | "rangoli-ring"
    | "bead-bowl"
    | "goli-marbles"
    | "brass-beads"
    | "monsoon-pearls"
    | "night-flight"
    | "akash-ganga"
    | "himalaya-snow"
    | "gulmarg-drifts"
    | "peacock-ring"
    | "festival-wheel";
  /**
   * What each speck is drawn as.
   * @default "powder"
   */
  style?: "powder" | "petals" | "stars" | "beads" | "flakes" | "dashes";
  /**
   * How finely the large balls, the flight and the dashes are drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * Beads pile up in a small bowl with "bowl" motion, or, as large shaded balls, fill the whole box.
   * @default "bowl"
   */
  fill?: "bowl" | "box";
  /**
   * How many specks there are: 20 to 1,500, and at most 300 large balls. A flight through the stars
   * adds two faint, far ones for each. Touch screens get half.
   * @default 420
   */
  count?: number;
  /**
   * A speck's radius in px, before `sizeVariety` and `depth`. For dashes, half their thickness.
   * @default 2
   */
  size?: number;
  /**
   * How much the specks differ in size.
   * @default 0.6
   */
  sizeVariety?: number;
  /**
   * The shape of a speck of powder.
   * @default "round"
   */
  dot?: "round" | "square" | "ring" | "sparkle";
  /**
   * Crystals with eight arms among small crosses and specks, or plain squares, or round flakes.
   * @default "crystal"
   */
  flake?: "crystal" | "square" | "round";
  /**
   * How large each pixel of a flake is, in px.
   * @default 3
   */
  pixelSize?: number;
  /**
   * The radius of the smallest large ball, as a share of the box's height.
   * @default 0.05
   */
  minSize?: number;
  /**
   * The radius of the largest one.
   * @default 0.1
   */
  maxSize?: number;
  /**
   * How deep the box of large balls is, in box heights.
   * @default 0.45
   */
  boxDepth?: number;
  /**
   * How many layers of stars one flies through.
   * @default 6
   */
  layers?: number;
  /**
   * A soft halo round each speck.
   * @default 0.1
   */
  glow?: number;
  /**
   * How far the crossed flares of the brightest stars reach.
   * @default 1
   */
  flare?: number;
  /**
   * How far the specks slowly brighten and dim.
   * @default 0.15
   */
  twinkle?: number;
  /**
   * How much nearer specks are larger, faster and softer than far ones.
   * @default 0.5
   */
  depth?: number;
  /**
   * How soft the nearest specks are.
   * @default 1
   */
  depthBlur?: number;
  /**
   * Joins specks that are near each other with fine curves.
   * @default false
   */
  links?: boolean;
  /**
   * How near two specks are joined, in px.
   * @default 90
   */
  linkDistance?: number;
  /**
   * The specks' first colour: a theme colour, or any CSS colour.
   * @default "foreground"
   */
  color1?: ColorToken | CssColor;
  /**
   * The specks' second colour.
   * @default "foreground"
   */
  color2?: ColorToken | CssColor;
  /**
   * The specks' third colour.
   * @default "chart-4"
   */
  color3?: ColorToken | CssColor;
  /**
   * Which speck takes which colour.
   * @default "random"
   */
  colorSpread?: "random" | "depth" | "pointer";
  /**
   * How the colours lie on the ring of dashes: flowing round it, in three parts of it, from its inside out, or anywhere.
   * @default "flow"
   */
  blendColors?: "flow" | "cone" | "rings" | "random";
  /**
   * How far the hue of each star one flies past may stray from its colour.
   * @default 0
   */
  hueSpread?: number;
  /**
   * How solid the specks are.
   * @default 0.85
   */
  opacity?: number;
  /**
   * What the large balls are made of.
   * @default "satin"
   */
  finish?: "satin" | "matte" | "gloss" | "frosted" | "metal";
  /**
   * The colour of the light that follows the pointer, which also warms the light from above.
   * @default "accent"
   */
  lightColor?: ColorToken | CssColor;
  /**
   * How strong the light on the large balls is.
   * @default 1
   */
  lightStrength?: number;
  /**
   * How dark the large balls are where they touch each other.
   * @default 0.7
   */
  shadow?: number;
  /**
   * How the specks move. "gather" forms a ring round the pointer, "bowl" piles up beads, and "fly" passes through layers of stars.
   * @default "drift"
   */
  motion?: "drift" | "fall" | "rise" | "gather" | "bowl" | "fly";
  /**
   * How fast they move.
   * @default 0.35
   */
  speed?: number;
  /**
   * Pushes them to one side: -1 left, 1 right.
   * @default 0
   */
  wind?: number;
  /**
   * How far they sway from side to side as they fall or rise.
   * @default 0.3
   */
  sway?: number;
  /**
   * How heavily they fall.
   * @default 1
   */
  gravity?: number;
  /**
   * How much beads bounce off each other.
   * @default 0.35
   */
  bounce?: number;
  /**
   * How much the large balls bounce off the box.
   * @default 0.4
   */
  wallBounce?: number;
  /**
   * How much the large balls hold on to each other.
   * @default 0.3
   */
  friction?: number;
  /**
   * Whether the stars come toward you or draw away.
   * @default "toward"
   */
  heading?: "toward" | "away";
  /**
   * The gathered ring's radius, in px.
   * @default 150
   */
  ringRadius?: number;
  /**
   * How broad the ring of dashes is.
   * @default 0.5
   */
  ringWidth?: number;
  /**
   * How strongly the ring draws specks in.
   * @default 0.5
   */
  ringPull?: number;
  /**
   * How many dashes stay as dots outside the ring.
   * @default 0.3
   */
  rest?: number;
  /**
   * How far the ring of dashes waves in and out.
   * @default 0.5
   */
  waveHeight?: number;
  /**
   * How many waves go round it.
   * @default 5
   */
  waveCount?: number;
  /**
   * How fast they go round.
   * @default 1
   */
  waveSpeed?: number;
  /**
   * How far the ring of dashes breathes in and out.
   * @default 0.3
   */
  pulse?: number;
  /**
   * How many lobes the ring has: 0 for a plain circle, up to 12.
   * @default 8
   */
  petals?: number;
  /**
   * How fast the gathered ring, or the sky one flies through, turns. Below 0 it turns the other way.
   * @default 1
   */
  turn?: number;
  /**
   * The ring moves by itself while the pointer is away.
   * @default false
   */
  autoMove?: boolean;
  /**
   * Falling specks gather along the bottom edge.
   * @default false
   */
  accumulate?: boolean;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * What the pointer does to the specks near it. The ring of dashes follows it unless this is "none".
   * @default "repel"
   */
  pointer?: "repel" | "attract" | "parallax" | "none";
  /**
   * How strongly it does it.
   * @default 0.8
   */
  pointerStrength?: number;
  /**
   * How far the pointer reaches, in px.
   * @default 130
   */
  pointerRadius?: number;
  /**
   * How large the ball of light is that the pointer moves among the large balls.
   * @default 1
   */
  pointerSize?: number;
  /**
   * The large balls can be picked up and thrown.
   * @default true
   */
  grab?: boolean;
  /**
   * What a click does: it sends out a flower of specks, pushes the balls or flakes away, streaks the stars, or sends a wave through the ring.
   * @default true
   */
  clickBurst?: boolean;
  /** How far the specks are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the specks take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
  /**
   * How the specks arrive: sprinkled from the top, gathering in from all round, or already there.
   * @default "sprinkle"
   */
  intro?: "sprinkle" | "gather" | "none";
}

/** Everything the specks look like and do, with every prop filled in. */
export type PowderDriftLook = Required<
  Omit<
    PowderDriftProps,
    | keyof ComponentProps<"div">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
> & { style: NonNullable<PowderDriftProps["style"]> };

export const powderDriftDefaults: PowderDriftLook = {
  style: "powder",
  quality: "medium",
  fill: "bowl",
  count: 420,
  size: 2,
  sizeVariety: 0.6,
  dot: "round",
  flake: "crystal",
  pixelSize: 3,
  minSize: 0.05,
  maxSize: 0.1,
  boxDepth: 0.45,
  layers: 6,
  glow: 0.1,
  flare: 1,
  twinkle: 0.15,
  depth: 0.5,
  depthBlur: 1,
  links: false,
  linkDistance: 90,
  color1: "foreground",
  color2: "foreground",
  color3: "chart-4",
  colorSpread: "random",
  blendColors: "flow",
  hueSpread: 0,
  opacity: 0.85,
  finish: "satin",
  lightColor: "accent",
  lightStrength: 1,
  shadow: 0.7,
  motion: "drift",
  speed: 0.35,
  wind: 0,
  sway: 0.3,
  gravity: 1,
  bounce: 0.35,
  wallBounce: 0.4,
  friction: 0.3,
  heading: "toward",
  ringRadius: 150,
  ringWidth: 0.5,
  ringPull: 0.5,
  rest: 0.3,
  waveHeight: 0.5,
  waveCount: 5,
  waveSpeed: 1,
  pulse: 0.3,
  petals: 8,
  turn: 1,
  autoMove: false,
  accumulate: false,
  pointer: "repel",
  pointerStrength: 0.8,
  pointerRadius: 130,
  pointerSize: 1,
  grab: true,
  clickBurst: true,
  intro: "sprinkle",
};

/** What draws a look: one of the loose specks, the bowl, or one of the four fuller drawings. */
export type PowderDriftKind =
  | "powder"
  | "petals"
  | "stars"
  | "beads"
  | "bowl"
  | "box"
  | "fly"
  | "flakes"
  | "dashes";

export const powderDriftKind = ({
  style = "powder",
  motion,
  fill,
}: Pick<PowderDriftProps, "style" | "motion" | "fill">): PowderDriftKind => {
  if (style === "flakes" || style === "dashes") return style;
  if (style === "beads" && fill === "box") return "box";
  if (style === "stars" && motion === "fly") return "fly";
  return motion === "bowl" ? "bowl" : style;
};

/** The colours in use, as CSS values. */
export const powderDriftColors = ({ color1, color2, color3 }: PowderDriftLook): string[] =>
  [color1, color2, color3].map(tokenColor);

/** A still version of the drawings that need WebGL2, as CSS gradients in the same colours. */
export const powderDriftStill = (look: PowderDriftLook, kind: PowderDriftKind): CSSProperties => {
  const [one, two, three] = powderDriftColors(look);
  const ball = (color = "", x: number, y: number) =>
    `radial-gradient(circle at ${x}% ${y}%, color-mix(in oklab, ${color} 50%, white), ${color} 22%, transparent 24%)`;
  const star = (color = "", x: number, y: number) =>
    `radial-gradient(circle at ${x}% ${y}%, ${color}, transparent 1.5%)`;
  // Balls in a tiled pile, stars in a tiled sky, and a ring of strokes all pointing at its middle.
  const pictures: Partial<Record<PowderDriftKind, string>> = {
    box: [ball(one, 25, 30), ball(two, 75, 30), ball(three, 50, 78)].join(","),
    fly: [star(one, 20, 30), star(two, 70, 15), star(three, 45, 75), star(one, 88, 62)].join(","),
    dashes: `repeating-conic-gradient(${one} 0deg 1.4deg, transparent 1.5deg 4deg)`,
  };
  return {
    opacity: look.opacity,
    backgroundImage: pictures[kind],
    backgroundSize:
      kind === "box" ? "16cqmin 16cqmin" : kind === "fly" ? "22cqmin 22cqmin" : undefined,
    ...(kind === "dashes"
      ? {
          maskImage:
            "radial-gradient(circle, transparent 18cqmin, black 24cqmin 34cqmin, transparent 42cqmin)",
        }
      : {}),
  };
};
