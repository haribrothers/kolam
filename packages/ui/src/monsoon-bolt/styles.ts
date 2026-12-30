import type { ComponentProps, CSSProperties, Ref } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

/** The box, and a way to bring a bolt down: to a point in px from its top left corner, or anywhere. */
export type MonsoonBoltHandle = HTMLDivElement & {
  strike(point?: { x: number; y: number }): void;
};

export const monsoonBoltStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

export interface MonsoonBoltProps extends Omit<ComponentProps<"div">, "color" | "ref"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "first-monsoon"
   */
  preset?: "first-monsoon" | "banyan-root" | "dry-storm" | "temple-spires";
  /**
   * How many bolts there are.
   * @default 1
   */
  bolts?: number;
  /**
   * How far apart two or more bolts are.
   * @default 0.5
   */
  spread?: number;
  /**
   * How many branches each bolt has.
   * @default 4
   */
  branches?: number;
  /**
   * How crooked the bolt is.
   * @default 0.5
   */
  jitter?: number;
  /**
   * How thick the bolt is.
   * @default 1
   */
  thickness?: number;
  /**
   * How far down the bolt reaches. At 1 it runs from the top to the bottom.
   * @default 1
   */
  size?: number;
  /**
   * Leans the bolt, in degrees.
   * @default 0
   */
  angle?: number;
  /**
   * Moves the bolt across the box, as a share of its width.
   * @default 0
   */
  offsetX?: number;
  /**
   * The colour of its glow.
   * @default "chart-2"
   */
  color?: ColorToken | CssColor;
  /**
   * How strong the smoky glow round the bolt is.
   * @default 0.6
   */
  glow?: number;
  /**
   * How bright the light is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far its brightness rises and falls. It is always slow, so it never flashes.
   * @default 0.4
   */
  waver?: number;
  /**
   * How far it fades toward the edges of the box, 0 to 1.
   * @default 0
   */
  edgeFade?: number;
  /**
   * Film grain, 0 to 1.
   * @default 0
   */
  grain?: number;
  /**
   * How much of it shows over the ground.
   * @default 1
   */
  opacity?: number;
  /**
   * How fast its path crawls. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * Holds it at the moment it is at.
   * @default false
   */
  paused?: boolean;
  /**
   * It bends toward the pointer and grows more branches there.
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
   * A click brings a bolt down to the place clicked.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It grows down from the top when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /** The box, with `strike(point?)` to bring a bolt down from a button. */
  ref?: Ref<MonsoonBoltHandle>;
  /** How far it is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the light takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type MonsoonBoltLook = Required<
  Omit<
    MonsoonBoltProps,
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
export const monsoonBoltDefaults: MonsoonBoltLook = {
  bolts: 1,
  spread: 0.5,
  branches: 4,
  jitter: 0.5,
  thickness: 1,
  size: 1,
  angle: 0,
  offsetX: 0,
  color: "chart-2",
  glow: 0.6,
  brightness: 1,
  waver: 0.4,
  edgeFade: 0,
  grain: 0,
  opacity: 1,
  speed: 1,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  clickEffect: true,
  entrance: true,
};

/** The colour in use, as a CSS value. */
export const monsoonBoltColors = (look: MonsoonBoltLook): string[] => [tokenColor(look.color)];

/** Where a still bolt turns on its way down, in percent across from its middle and down the box. */
const turns = [
  [0, 0],
  [3, 9],
  [1, 14],
  [5, 25],
  [2, 33],
  [4, 41],
  [-2, 52],
  [0, 60],
  [-5, 71],
  [-3, 80],
  [-7, 100],
] as const;
const branches = [
  [4, 41],
  [9, 50],
  [8, 56],
  [14, 69],
  [8.3, 57],
  [8.5, 50],
] as const;

/** A bolt held still, cut out of its colour, without WebGL2. */
export const monsoonBoltStill = (look: MonsoonBoltLook): CSSProperties => {
  const at = ([x, y]: readonly [number, number], side: number) => {
    const wide = side * look.thickness * (0.5 - 0.35 * (y / 100));
    const across =
      50 +
      look.offsetX * 100 +
      x * (0.5 + look.jitter) -
      y * Math.tan((look.angle * Math.PI) / 180) * 0.56;
    return `${(across + wide).toFixed(2)}% ${(y * look.size).toFixed(1)}%`;
  };
  const points = [
    ...turns.slice(0, 6).map((turn) => at(turn, 0.5)),
    ...(look.branches > 0 ? branches.map((turn) => at(turn, 0)) : []),
    ...turns.slice(6).map((turn) => at(turn, 0.5)),
    ...[...turns].reverse().map((turn) => at(turn, -0.5)),
  ];
  const [color = ""] = monsoonBoltColors(look);
  return {
    background: `linear-gradient(color-mix(in oklab, ${color}, var(--foreground) 40%), ${color})`,
    clipPath: `polygon(${points.join(", ")})`,
    opacity: look.opacity,
  };
};
