import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

/** A point the scan finds, as percentages of the box from its top left corner. */
export interface ScanPoint {
  x: number;
  y: number;
}

export const scanSweepStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "@container-size pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface ScanSweepProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lighthouse"
   */
  preset?:
    | "lighthouse"
    | "harbour-floor"
    | "temple-gong"
    | "night-tide"
    | "loom-light"
    | "monsoon-rain";
  /**
   * A finely drawn dial, or a field of waving lines that a scan lights one after another.
   * @default "round"
   */
  style?: "round" | "lines";
  /**
   * round: an arm that turns round the dial, or rings that grow from its middle.
   * @default "sweep"
   */
  mode?: "sweep" | "pulse";
  /**
   * How large the drawing is. A dial of 1 is as high as the box.
   * @default 0.9
   */
  scale?: number;
  /**
   * round: how many rings the dial has.
   * @default 6
   */
  rings?: number;
  /**
   * round: how many spokes the dial has.
   * @default 12
   */
  spokes?: number;
  /**
   * round: small ticks along the cross and round the outer ring.
   * @default true
   */
  ticks?: boolean;
  /**
   * round: lays the dial back like a floor, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * round: where the middle of the dial is across the box.
   * @default 0.5
   */
  centerX?: number;
  /**
   * round: where the middle of the dial is down the box.
   * @default 0.5
   */
  centerY?: number;
  /**
   * lines: which way the scan travels.
   * @default "vertical"
   */
  direction?: "vertical" | "horizontal" | "diagonal";
  /**
   * lines: how many lines there are.
   * @default 1
   */
  density?: number;
  /**
   * lines: how many waves run along a line.
   * @default 1
   */
  waveCount?: number;
  /**
   * lines: how high the waves are.
   * @default 1
   */
  waveHeight?: number;
  /**
   * How thick the lines are, in px.
   * @default 1
   */
  lineWidth?: number;
  /**
   * The resting grid or lines: a theme colour, or any CSS colour.
   * @default "muted-foreground"
   */
  color?: "muted-foreground" | "faint-foreground" | "border" | ColorToken | CssColor;
  /**
   * What the scan lights.
   * @default "accent"
   */
  color2?: ColorToken | CssColor;
  /**
   * The hottest part of the light.
   * @default "foreground"
   */
  color3?: ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
  /**
   * round: how much of the dial shows at rest.
   * @default 0.5
   */
  gridOpacity?: number;
  /**
   * How much light spills from what is lit.
   * @default 0.4
   */
  glow?: number;
  /**
   * How long what the scan has lit goes on glowing.
   * @default 0.5
   */
  trail?: number;
  /**
   * lines: how far the hottest line parts into colours.
   * @default 0.5
   */
  fringe?: number;
  /**
   * lines: how strong the fine, still lines of a screen are. 0 turns them off.
   * @default 0.4
   */
  screenLines?: number;
  /**
   * round: how many contacts move about by themselves.
   * @default 6
   */
  contacts?: number;
  /**
   * round: how much fine speckle the scan lights.
   * @default 0.35
   */
  clutter?: number;
  /**
   * round: how large the contacts are.
   * @default 1
   */
  pointSize?: number;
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
   * How fast it moves: at 1 the arm goes round once every 4 s. Below 0 it runs the other way.
   * @default 1
   */
  speed?: number;
  /**
   * lines: how fast the scan crosses the lines.
   * @default 1
   */
  scanSpeed?: number;
  /**
   * lines: how far apart one scan and the next are.
   * @default 1
   */
  scanGap?: number;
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
   * lines: the lines bend apart round the pointer, or pinch together.
   * @default "part"
   */
  pointerEffect?: "part" | "pinch";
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
   * A click sends a ring of light through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It opens when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /** round: your own contacts, each at a place in the box as percentages from its top left corner. */
  points?: readonly ScanPoint[];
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
export type ScanSweepLook = Required<
  Omit<
    ScanSweepProps,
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
export const scanSweepDefaults: ScanSweepLook = {
  style: "round",
  mode: "sweep",
  scale: 0.9,
  rings: 6,
  spokes: 12,
  ticks: true,
  tilt: 0,
  centerX: 0.5,
  centerY: 0.5,
  direction: "vertical",
  density: 1,
  waveCount: 1,
  waveHeight: 1,
  lineWidth: 1,
  color: "muted-foreground",
  color2: "accent",
  color3: "foreground",
  brightness: 1,
  gridOpacity: 0.5,
  glow: 0.4,
  trail: 0.5,
  fringe: 0.5,
  screenLines: 0.4,
  contacts: 6,
  clutter: 0.35,
  pointSize: 1,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  scanSpeed: 1,
  scanGap: 1,
  followPointer: true,
  pointerEffect: "part",
  pointerPull: 1,
  pointerSize: 1,
  clickEffect: true,
  entrance: true,
  points: [],
};

/** The colours in use, as CSS values: the resting one, the lit one and the hottest. */
export const scanSweepColors = (look: ScanSweepLook): string[] =>
  [look.color, look.color2, look.color3].map(tokenColor);

/** A still version of each style in its own colours, without WebGL2. */
export const scanSweepStill = (look: ScanSweepLook): CSSProperties => {
  const [rest = "", lit = "", hot = ""] = scanSweepColors(look);
  const fade = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  const middle = `${look.centerX * 100}% ${look.centerY * 100}%`;
  const grid = `repeating-radial-gradient(circle at ${middle}, transparent 0 calc(${50 / look.rings}cqmin - 1px), ${fade(rest, 60)} calc(${50 / look.rings}cqmin))`;
  const light =
    look.mode === "pulse"
      ? `repeating-radial-gradient(circle at ${middle}, transparent 0 8cqmin, ${fade(lit, 60)} 19cqmin, ${hot} 19.2cqmin 19.5cqmin, transparent 19.7cqmin 21cqmin)`
      : `conic-gradient(from 60deg at ${middle}, transparent 240deg, ${fade(lit, 45)} 359deg, ${hot} 360deg)`;
  const stills: Record<ScanSweepLook["style"], CSSProperties> = {
    round: {
      background: `${light}, ${grid}`,
      maskImage: `radial-gradient(circle calc(50cqmin * ${look.scale}) at ${middle}, black 99%, transparent)`,
    },
    lines: {
      background: `linear-gradient(transparent 20%, ${lit} 59%, ${hot} 59.5% 60.5%, transparent 61%), ${fade(rest, 30)}`,
      maskImage: "repeating-linear-gradient(black 0 2px, transparent 2px 5.95%)",
    },
  };
  return { ...stills[look.style], opacity: look.opacity };
};
