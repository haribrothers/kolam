import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const pulliTrailStyles = tv({
  slots: {
    root: "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]",
    canvas: "block size-full select-none",
  },
});

/** `style` picks the look here, so the layer takes its inline styles from a class instead. */
export interface PulliTrailProps
  extends Omit<ComponentProps<"div">, "style" | "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep-kolam"
   */
  preset?:
    | "doorstep-kolam"
    | "kite-string"
    | "lamp-light"
    | "incense"
    | "fireflies"
    | "quicksilver"
    | "wet-tiles"
    | "photo-table"
    | "festival-streamers"
    | "word-of-mouth"
    | "surveyor";
  /**
   * What follows the pointer: dots that join into a kolam line, an elastic thread, light, smoke, a
   * swarm of specks, a drop of liquid, melting squares, pictures, ribbons, words, or two hairlines
   * with the coordinates.
   * @default "pulli"
   */
  style?:
    | "pulli"
    | "thread"
    | "glow"
    | "smoke"
    | "swarm"
    | "blob"
    | "pixel"
    | "image"
    | "ribbon"
    | "text"
    | "cross";
  /**
   * Its colour: a theme colour, such as "chart-2", or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour it turns to.
   * @default "chart-2"
   */
  color2?: ColorToken | CssColor;
  /**
   * How big it is, in px. Left out, each style has a size of its own: 10 is the dots'.
   * @default 10
   */
  size?: number;
  /**
   * How long the trail lasts, in seconds.
   * @default 0.6
   */
  length?: number;
  /**
   * How far it hangs behind the pointer: 0 keeps up with it.
   * @default 0.4
   */
  lag?: number;
  /**
   * What the drop is made of.
   * @default "chrome"
   */
  finish?: "chrome" | "jelly" | "pearl" | "ink";
  /**
   * A click throws out a ring of dots. The drop always splashes.
   * @default false
   */
  clickBurst?: boolean;
  /**
   * The words `text` leaves behind, letter by letter.
   * @default "hello"
   */
  text?: string;
  /**
   * The letters are stamped and left behind, or follow the pointer in a chain.
   * @default "stamp"
   */
  textMode?: "stamp" | "follow";
  /** The addresses of the pictures `image` leaves behind, in turn. */
  images?: readonly string[];
  /**
   * How many ribbons.
   * @default 3
   */
  ribbons?: number;
}

/** What the drawing reads, with every prop filled in. */
export type PulliTrailLook = Required<
  Pick<
    PulliTrailProps,
    | "style"
    | "color"
    | "color2"
    | "size"
    | "length"
    | "lag"
    | "finish"
    | "clickBurst"
    | "text"
    | "textMode"
    | "images"
    | "ribbons"
  >
>;

export const pulliTrailDefaults: PulliTrailLook = {
  style: "pulli",
  color: "accent",
  color2: "chart-2",
  size: 10,
  length: 0.6,
  lag: 0.4,
  finish: "chrome",
  clickBurst: false,
  text: "hello",
  textMode: "stamp",
  images: [],
  ribbons: 3,
};

/** Each style's own size, in px: a dot, a line, a letter or the whole of what follows. */
export const pulliTrailSizes: Readonly<Record<PulliTrailLook["style"], number>> = {
  pulli: 10,
  thread: 3,
  glow: 120,
  smoke: 70,
  swarm: 90,
  blob: 64,
  pixel: 18,
  image: 110,
  ribbon: 16,
  text: 26,
  cross: 1,
};

/** The least and the most of each number that isn't a share from 0 to 1. */
export const pulliTrailLimits: Readonly<Record<string, readonly [number, number]>> = {
  size: [1, 320],
  length: [0.1, 4],
  ribbons: [1, 6],
};
