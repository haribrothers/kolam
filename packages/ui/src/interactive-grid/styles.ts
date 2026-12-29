import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const interactiveGridStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface InteractiveGridProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "courtyard-stones"
   */
  preset?:
    | "courtyard-stones"
    | "honeycomb-lamps"
    | "pulli-ripple"
    | "monsoon-puddles"
    | "reed-field"
    | "cube-court"
    | "compass-needles"
    | "mustard-seeds"
    | "fishing-net";
  /**
   * How the grid answers: cells light up and leave a trail, its lines bend like a net on water, cells turn to the pointer, or they are pushed along and spring back. Each looks its best with the cell of its own preset: squares, squares, lines and dots. Every effect works with every cell.
   * @default "light"
   */
  effect?: "light" | "ripple" | "turn" | "spring";
  /**
   * What a cell is. Squares and shapes make a net, best with `light` and `ripple`. Lines are for `turn`, and dots for `spring` and `ripple`. Cubes are solid: they turn in space with `turn`, tip with the water in `ripple`, are knocked over by `spring` and fill with light in `light`.
   * @default "square"
   */
  cell?: "square" | "dot" | "line" | "shape" | "cube";
  /**
   * Which shape a cell is with `cell="shape"`.
   * @default "hexagon"
   */
  shape?: "hexagon" | "triangle" | "diamond" | "circle" | "tile";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * How large everything in it is.
   * @default 1
   */
  scale?: number;
  /**
   * How wide a cell is, in px.
   * @default 28
   */
  cellSize?: number;
  /**
   * How wide a dot is at rest, in px.
   * @default 3
   */
  dotSize?: number;
  /**
   * How thick a line is at rest, in px.
   * @default 1
   */
  lineWidth?: number;
  /**
   * Whole lines, dashes, dots, or only the crosses where lines meet.
   * @default "solid"
   */
  lineStyle?: "solid" | "dashed" | "dots" | "crosses";
  /**
   * How far apart cells stand, as a share of a cell.
   * @default 0
   */
  gap?: number;
  /**
   * How round a cell's corners are, or the ends of a line.
   * @default 0
   */
  roundness?: number;
  /**
   * How far the grid leans back or forward, in degrees.
   * @default 0
   */
  tiltX?: number;
  /**
   * How far the grid turns to one side, in degrees.
   * @default 0
   */
  tiltY?: number;
  /**
   * Which way the grid is turned, in degrees.
   * @default 0
   */
  angle?: number;
  /**
   * How near the cubes are: at 0 their far sides are as large as their near ones.
   * @default 0.4
   */
  perspective?: number;
  /**
   * The light on the cells: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * What the light runs into further out and as it fades.
   * @default "chart-5"
   */
  color2?: ColorToken | CssColor;
  /**
   * The grid before anything lights it.
   * @default "faint-foreground"
   */
  color3?:
    | "faint-foreground"
    | "muted-foreground"
    | "border"
    | "accent-subtle"
    | ColorToken
    | CssColor;
  /**
   * What fills a lit cell.
   * @default "accent-subtle"
   */
  fillColor?:
    | "faint-foreground"
    | "muted-foreground"
    | "border"
    | "accent-subtle"
    | ColorToken
    | CssColor;
  /**
   * The faces of the cubes.
   * @default "border"
   */
  faceColor?:
    | "faint-foreground"
    | "muted-foreground"
    | "border"
    | "accent-subtle"
    | ColorToken
    | CssColor;
  /**
   * The edges of the cubes.
   * @default "muted-foreground"
   */
  edgeColor?:
    | "faint-foreground"
    | "muted-foreground"
    | "border"
    | "accent-subtle"
    | ColorToken
    | CssColor;
  /**
   * The light takes every hue in turn, starting from its own colour.
   * @default false
   */
  rainbow?: boolean;
  /**
   * How strong the grid is before anything lights it.
   * @default 0.8
   */
  restOpacity?: number;
  /**
   * How strongly a lit cell is filled.
   * @default 0.3
   */
  fillOpacity?: number;
  /**
   * How solid the faces of the cubes are.
   * @default 0.85
   */
  faceOpacity?: number;
  /**
   * How much darker the sides of a cube that face away from the light are.
   * @default 0.7
   */
  shading?: number;
  /**
   * How bright it is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.3
   */
  glow?: number;
  /**
   * A fine grain over it.
   * @default 0
   */
  grain?: number;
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
   * Which way the whole grid slides.
   * @default "none"
   */
  drift?: "none" | "up" | "down" | "left" | "right" | "diagonal";
  /**
   * A light moves over the grid by itself until the pointer comes.
   * @default true
   */
  wander?: boolean;
  /**
   * How many cells light up softly by themselves.
   * @default 0
   */
  twinkle?: number;
  /**
   * Where rings start by themselves.
   * @default "center"
   */
  autoRipple?: "center" | "random" | "none";
  /**
   * Seconds between two rings of its own.
   * @default 2
   */
  rippleEvery?: number;
  /**
   * How fast rings travel.
   * @default 1
   */
  rippleSpeed?: number;
  /**
   * How broad a ring is.
   * @default 1
   */
  rippleSize?: number;
  /**
   * How far rings bend the grid and how brightly they light it.
   * @default 1
   */
  rippleStrength?: number;
  /**
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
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
   * How far from the pointer it answers.
   * @default 1
   */
  pointerSize?: number;
  /**
   * A click or a tap sends a ring outward from where it is.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * How far a click's ring travels, in heights of the box.
   * @default 1
   */
  clickReach?: number;
  /**
   * Light falls on every cell near the pointer, or only on the one under it.
   * @default "area"
   */
  reach?: "area" | "cell";
  /**
   * How light fades away from the pointer: softly, evenly, or not until its edge.
   * @default "smooth"
   */
  falloff?: "smooth" | "linear" | "sharp";
  /**
   * How long a cell stays lit before it fades, in seconds.
   * @default 0.1
   */
  hold?: number;
  /**
   * How long a cell takes to fade, in seconds.
   * @default 0.48
   */
  fadeTime?: number;
  /**
   * How much longer some cells stay lit than others, which leaves a trail behind the light.
   * @default 0.4
   */
  trail?: number;
  /**
   * Cells stand in rings round the pointer, point at it, wind into it, or follow the lines between two poles.
   * @default "around"
   */
  mode?: "around" | "toward" | "spiral" | "poles";
  /**
   * What a line is: a stroke, an arrow or a compass needle.
   * @default "line"
   */
  mark?: "line" | "arrow" | "needle";
  /**
   * How long a stroke is, as a share of its cell.
   * @default 0.85
   */
  markLength?: number;
  /**
   * How far a cell may turn, in degrees. At 90 a stroke can point any way. A cube turns half as far.
   * @default 90
   */
  maxAngle?: number;
  /**
   * How heavy the cells are: heavier ones turn more slowly.
   * @default 0.35
   */
  inertia?: number;
  /**
   * How much later cells further away follow.
   * @default 0.6
   */
  delay?: number;
  /**
   * How far each cell strays from where it should point.
   * @default 0
   */
  scatter?: number;
  /**
   * How far a quick sweep spins the cubes it passes.
   * @default 1
   */
  brush?: number;
  /**
   * How much longer cells get: near the pointer with `turn`, and along the way they move with `spring`.
   * @default 1
   */
  stretch?: number;
  /**
   * How much cells swing past their place before they settle.
   * @default 0.5
   */
  bounce?: number;
  /**
   * How hard the pointer pushes the cells.
   * @default 1
   */
  strength?: number;
  /**
   * How strongly cells pull on their neighbours.
   * @default 0.45
   */
  tension?: number;
  /**
   * How long cells take to come back, in seconds.
   * @default 1.3
   */
  returnTime?: number;
  /**
   * How much cells grow while they are pushed. At 1 a dot doubles.
   * @default 1
   */
  swell?: number;
  /**
   * The grid spreads out from the middle when it first shows.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
  /** How far the grid is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the grid takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type InteractiveGridLook = Required<
  Omit<
    InteractiveGridProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

/** What each prop is when neither it nor the preset sets it. */
export const interactiveGridDefaults: InteractiveGridLook = {
  effect: "light",
  cell: "square",
  shape: "hexagon",
  quality: "medium",
  scale: 1,
  cellSize: 28,
  dotSize: 3,
  lineWidth: 1,
  lineStyle: "solid",
  gap: 0,
  roundness: 0,
  tiltX: 0,
  tiltY: 0,
  angle: 0,
  perspective: 0.4,
  color: "accent",
  color2: "chart-5",
  color3: "faint-foreground",
  fillColor: "accent-subtle",
  faceColor: "border",
  edgeColor: "muted-foreground",
  rainbow: false,
  restOpacity: 0.8,
  fillOpacity: 0.3,
  faceOpacity: 0.85,
  shading: 0.7,
  brightness: 1,
  glow: 0.3,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  drift: "none",
  wander: true,
  twinkle: 0,
  autoRipple: "center",
  rippleEvery: 2,
  rippleSpeed: 1,
  rippleSize: 1,
  rippleStrength: 1,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  clickEffect: true,
  clickReach: 1,
  reach: "area",
  falloff: "smooth",
  hold: 0.1,
  fadeTime: 0.48,
  trail: 0.4,
  mode: "around",
  mark: "line",
  markLength: 0.85,
  maxAngle: 90,
  inertia: 0.35,
  delay: 0.6,
  scatter: 0,
  brush: 1,
  stretch: 1,
  bounce: 0.5,
  strength: 1,
  tension: 0.45,
  returnTime: 1.3,
  swell: 1,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. */
export const interactiveGridColors = (look: InteractiveGridLook): string[] =>
  [look.color, look.color2, look.color3, look.fillColor, look.faceColor, look.edgeColor].map(
    tokenColor,
  );

/** A still version of each effect in its own colours, as CSS gradients, without WebGL2. */
export const interactiveGridStill = (look: InteractiveGridLook): CSSProperties => {
  const [a = "", , rest = ""] = interactiveGridColors(look);
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const size = look.cellSize * look.scale;
  const { lineWidth: line, dotSize: dot } = look;
  // The light lies where each effect would have it: a pool, a ring, or close round the middle.
  const lights = {
    light: `radial-gradient(circle at 64% 40%, ${ink(a, 100)}, ${ink(rest, 55)} 24%, ${ink(rest, 20)})`,
    ripple: `radial-gradient(circle, ${ink(rest, 30)} 22%, ${ink(a, 100)} 30%, ${ink(rest, 30)} 38%, ${ink(a, 60)} 62%, ${ink(rest, 20)} 72%)`,
    turn: `radial-gradient(circle, ${ink(a, 100)}, ${ink(rest, 60)} 45%, ${ink(rest, 25)})`,
    spring: `radial-gradient(ellipse 40% 26% at 36% 62%, ${ink(a, 100)}, ${ink(rest, 50)})`,
  };
  const marks = {
    dot: [`radial-gradient(circle, black ${dot / 2}px, transparent ${dot / 2 + 0.5}px)`],
    line: [
      `linear-gradient(transparent calc(50% - ${line / 2}px), black 0 calc(50% + ${line / 2}px), transparent 0)`,
    ],
    cube: [`linear-gradient(black, black)`],
    net: [
      `linear-gradient(black ${line}px, transparent 0)`,
      `linear-gradient(90deg, black ${line}px, transparent 0)`,
    ],
  };
  const { cell } = look;
  const own = cell === "dot" || cell === "line" || cell === "cube" ? cell : "net";
  // Strokes and cubes stand apart, so their tiles leave a gap.
  const gap = own === "line" || own === "cube" ? 0.6 : 1;
  return {
    opacity: look.opacity,
    backgroundImage: lights[look.effect],
    maskImage: marks[own].join(", "),
    maskSize: `${size * gap}px ${size * gap}px`,
    ...(gap < 1 ? { maskRepeat: "space" } : {}),
  };
};
