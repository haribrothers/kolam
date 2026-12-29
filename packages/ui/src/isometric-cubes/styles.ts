import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const isometricCubesKeyframes =
  "@keyframes kolam-cubes-rise{from{translate:0 0}to{translate:0 var(--k-rise)}}";

export const isometricCubesStyles = tv({
  slots: {
    root: "group/isometric-cubes relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    // Safari leaves out part of what hangs outside a moving box that has no size, so a row has a little.
    row: [
      "absolute size-px animate-[kolam-cubes-rise_calc(var(--duration-ambient)*var(--k-every))_var(--ease-in-out)_infinite_alternate] [animation-delay:calc(var(--duration-ambient)*var(--k-ahead)*-1)]",
      "group-data-paused/isometric-cubes:[animation-play-state:paused] group-data-still/isometric-cubes:animate-none motion-reduce:animate-none",
    ],
    cube: "absolute top-(--k-y) left-(--k-x) w-(--k-size)",
    blocks: [
      "h-[calc(var(--k-size)*2)] [clip-path:polygon(50%_0,100%_14.43%,100%_85.57%,50%_100%,0_85.57%,0_14.43%)]",
      "bg-[conic-gradient(from_60deg_at_50%_28.87%,var(--k-right)_120deg,var(--k-left)_0_240deg,var(--k-top)_0)]",
    ],
    tiles:
      "h-[calc(var(--k-size)*0.5774)] scale-[0.93] bg-(--k-top) [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface IsometricCubesProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "stepwell"
   */
  preset?: "stepwell" | "terracotta-yard" | "paddy-terraces" | "gopuram-stones";
  /** Solid blocks, or flat tiles. */
  style?: "blocks" | "tiles";
  /** How wide a block is, in px. A very large box uses larger ones, so there are never more than 450. */
  size?: number;
  /** How uneven the field is at rest: 0 sets every block level. */
  relief?: number;
  /** How high they rise, as a share of their own size. */
  rise?: number;
  /** Sends a ripple out from the pointer. */
  followPointer?: boolean;
  /** How fast they rise and fall. */
  speed?: number;
  /** Most of the blocks: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The others. */
  color2?: ColorToken | CssColor;
  /** The share of blocks in the second colour. */
  mix?: number;
  /** How strong the blocks are. */
  strength?: number;

  /** How far the blocks are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the blocks take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type IsometricCubesLook = Required<
  Pick<
    IsometricCubesProps,
    | "style"
    | "size"
    | "relief"
    | "rise"
    | "followPointer"
    | "speed"
    | "color"
    | "color2"
    | "mix"
    | "strength"
  >
>;

/** The most blocks there are, however large the box. */
const most = 450;
/** The blocks of a row rise in this many groups, each with a moment of its own. */
const groups = 3;

/** How many shades the tops come in, so that neighbours can be told apart. */
const tones = 4;

const scatter = (index: number, salt: number) => {
  const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/** Blocks side by side that rise together, and how far into the wave they start, 0 to 1. */
export interface CubeGroup {
  y: number;
  ahead: number;
  cubes: { x: number; lift: number; tone: number; second: boolean }[];
}

/** The blocks that fill a box, the furthest first, and how wide each is. */
export const cubesOf = (
  look: Pick<IsometricCubesLook, "size" | "mix" | "relief" | "style">,
  width: number,
  height: number,
): { size: number; groups: CubeGroup[] } => {
  // Rows are half a tile's height apart, and every other one is set in by half a tile.
  const size = Math.round(Math.max(look.size, Math.sqrt((width * height) / (0.2887 * most * 0.8))));
  const step = size * 0.2887;
  const cols = Math.ceil(width / size) + 1;
  const rows = Math.ceil(height / step) + 3;
  return {
    size,
    groups: Array.from({ length: rows * groups }, (_, index): CubeGroup => {
      const [row, group] = [Math.floor(index / groups), index % groups];
      const from = Math.floor((group * cols) / groups);
      return {
        y: (row - 2) * step,
        ahead: (row * 0.13 + group * 0.31 + 0.12 * scatter(row, group)) % 2,
        cubes: Array.from(
          { length: Math.floor(((group + 1) * cols) / groups) - from },
          (_, at) => ({
            x: (from + at - (row % 2 ? 0 : 0.5)) * size,
            // Some stand higher than others, in four steps. Tiles lie flatter than blocks.
            lift: Math.round(
              Math.floor(scatter(row * 17 + from + at, 8) * 4) *
                look.relief *
                size *
                (look.style === "tiles" ? 0.06 : 0.17),
            ),
            tone: Math.floor(scatter(row * 23 + from + at, 9) * tones),
            second: scatter(row * 31 + from + at, 5) < look.mix,
          }),
        ),
      };
    }),
  };
};

/** How much of a block's colour is in each face; the rest is the page's ground. */
export const faceShares = { top: [18, 23, 28, 33], left: 68, right: 47 };
/** Half a rise, as a share of the ambient duration. */
export const risePace = (speed: number) => 0.28 / speed;
