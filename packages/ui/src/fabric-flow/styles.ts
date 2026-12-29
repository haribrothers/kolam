import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const fabricFlowStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface FabricFlowProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "silk-sari"
   */
  preset?:
    | "silk-sari"
    | "temple-border"
    | "zari-satin"
    | "thar-dusk"
    | "handloom-slats"
    | "festival-lamps"
    | "gauze-curtain"
    | "monsoon-mist"
    | "ribbon-dance"
    | "kite-trails"
    | "peacock-shot"
    | "lotus-silk"
    | "kasavu-drape"
    | "indigo-shawl";
  /**
   * Glossy folds, a land of dunes, a row of upright bars, one folded veil, arcs of light, a liquid that changes colour, or one heavy fold seen close up.
   * @default "sheen"
   */
  style?: "sheen" | "satin" | "sliced" | "veil" | "bends" | "iridescent" | "drape";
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
   * How many folds cross the box.
   * @default 5
   */
  foldCount?: number;
  /**
   * How deep the folds are: deeper ones fall darker between their ridges.
   * @default 1
   */
  depth?: number;
  /**
   * Fine ripples along the folds.
   * @default 0.3
   */
  ripple?: number;
  /**
   * How high the dunes rise.
   * @default 1
   */
  height?: number;
  /**
   * How wide the dunes are.
   * @default 1
   */
  duneSize?: number;
  /**
   * From round hills at 0 to long, sharp crests at 1.
   * @default 0.35
   */
  duneShape?: number;
  /**
   * How much the dunes wind and lean into one another.
   * @default 0.35
   */
  turbulence?: number;
  /**
   * Small folds over the dunes.
   * @default 0.25
   */
  relief?: number;
  /**
   * How many waves of colour shape the bars.
   * @default 3
   */
  waveLayers?: number;
  /**
   * How far apart the bars are, in px.
   * @default 28
   */
  spacing?: number;
  /**
   * How much of its space a bar fills.
   * @default 0.5
   */
  barWidth?: number;
  /**
   * How tall each wave's stretch of a bar is.
   * @default 1
   */
  ribbonHeight?: number;
  /**
   * How far apart the waves are.
   * @default 1
   */
  spread?: number;
  /**
   * How high the waves rise.
   * @default 1
   */
  waveHeight?: number;
  /**
   * Cuts across the bars, to make them stacks of blocks.
   * @default 0
   */
  cuts?: number;
  /**
   * How wide the ribbons are.
   * @default 1
   */
  ribbonWidth?: number;
  /**
   * How many ribbons there are.
   * @default 3
   */
  ribbonCount?: number;
  /**
   * How many times the waves rise and fall along the row.
   * @default 1
   */
  waveCount?: number;
  /**
   * How far the cloth is wound round itself.
   * @default 1
   */
  twist?: number;
  /**
   * How deeply it is folded, and how strong its creases are.
   * @default 1
   */
  fold?: number;
  /**
   * How much it curves.
   * @default 1
   */
  bend?: number;
  /**
   * How many finer folds it has.
   * @default 0.5
   */
  detail?: number;
  /**
   * Which way it runs, in degrees.
   * @default 35
   */
  angle?: number;
  /**
   * How far the view rolls to one side, in degrees.
   * @default 0
   */
  tilt?: number;
  /**
   * How high above the dunes the view is.
   * @default 0.8
   */
  eyeHeight?: number;
  /**
   * How near the view is.
   * @default 1
   */
  zoom?: number;
  /**
   * How far the row turns away from the view.
   * @default 0.6
   */
  recede?: number;
  /**
   * How much the row curves as it goes.
   * @default 0.3
   */
  curve?: number;
  /**
   * How far down the box the row stands.
   * @default 0.7
   */
  position?: number;
  /**
   * How soft the bars out of focus are.
   * @default 0.5
   */
  blur?: number;
  /**
   * How far the view turns toward the pointer.
   * @default 1
   */
  lean?: number;
  /**
   * Its main colour: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` for none.
   * @default "chart-5"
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
   * The colour of the light on the ridges.
   * @default "foreground"
   */
  shineColor?: ColorToken | CssColor;
  /**
   * The colour of the haze along the horizon.
   * @default "chart-4"
   */
  horizonColor?: ColorToken | CssColor;
  /**
   * The colour of the light on the crests.
   * @default "foreground"
   */
  crestColor?: ColorToken | CssColor;
  /**
   * Turns every colour round the colour wheel, in degrees.
   * @default 0
   */
  hueShift?: number;
  /**
   * How strong the colours are. At 0 it is grey.
   * @default 1
   */
  saturation?: number;
  /**
   * How bright it is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far apart its lights and darks are.
   * @default 1
   */
  contrast?: number;
  /**
   * How brightly it catches the light.
   * @default 0.5
   */
  shine?: number;
  /**
   * How softly the light falls into shadow.
   * @default 0.5
   */
  softness?: number;
  /**
   * Where the light comes from, in degrees round the view.
   * @default -35
   */
  lightAngle?: number;
  /**
   * How thick the air is far away.
   * @default 0.5
   */
  haze?: number;
  /**
   * How far light spills from the bright parts.
   * @default 0.3
   */
  glow?: number;
  /**
   * A fine grain over it.
   * @default 0.2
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
   * Holds it where it is.
   * @default false
   */
  paused?: boolean;
  /**
   * How far the folds sway from side to side.
   * @default 0.4
   */
  sway?: number;
  /**
   * How much the dunes rise and sink.
   * @default 0.4
   */
  swell?: number;
  /**
   * The waves run the other way.
   * @default false
   */
  reverse?: boolean;
  /**
   * How much the folds change shape.
   * @default 1
   */
  flow?: number;
  /**
   * How fast the arcs turn round the box. 0 keeps them where they are.
   * @default 0.2
   */
  turn?: number;
  /**
   * Which way it turns, or to and fro.
   * @default "forward"
   */
  heading?: "forward" | "back" | "both";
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
   * How far the pointer drags the liquid with it.
   * @default 0.5
   */
  stir?: number;
  /**
   * A click or a tap sends a movement through it.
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
  /** How far the cloth is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the cloth takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything a drawing is told, with every prop filled in. */
export type FabricFlowLook = Required<
  Omit<
    FabricFlowProps,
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
export const fabricFlowDefaults: FabricFlowLook = {
  style: "sheen",
  quality: "medium",
  scale: 1,
  foldCount: 5,
  depth: 1,
  ripple: 0.3,
  height: 1,
  duneSize: 1,
  duneShape: 0.35,
  turbulence: 0.35,
  relief: 0.25,
  waveLayers: 3,
  spacing: 28,
  barWidth: 0.5,
  ribbonHeight: 1,
  spread: 1,
  waveHeight: 1,
  cuts: 0,
  ribbonWidth: 1,
  ribbonCount: 3,
  waveCount: 1,
  twist: 1,
  fold: 1,
  bend: 1,
  detail: 0.5,
  angle: 35,
  tilt: 0,
  eyeHeight: 0.8,
  zoom: 1,
  recede: 0.6,
  curve: 0.3,
  position: 0.7,
  blur: 0.5,
  lean: 1,
  color: "accent",
  color2: "chart-5",
  color3: "transparent",
  color4: "transparent",
  color5: "transparent",
  shineColor: "foreground",
  horizonColor: "chart-4",
  crestColor: "foreground",
  hueShift: 0,
  saturation: 1,
  brightness: 1,
  contrast: 1,
  shine: 0.5,
  softness: 0.5,
  lightAngle: -35,
  haze: 0.5,
  glow: 0.3,
  grain: 0.2,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  sway: 0.4,
  swell: 0.4,
  reverse: false,
  flow: 1,
  turn: 0.2,
  heading: "forward",
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  stir: 0.5,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** How many of the colours each style uses. */
export const fabricFlowColorCount = {
  sheen: 3,
  satin: 3,
  sliced: 5,
  veil: 3,
  bends: 5,
  iridescent: 5,
  drape: 2,
};

/** The colours in use, as CSS values. */
export const fabricFlowColors = (look: FabricFlowLook): string[] =>
  [look.color, look.color2, look.color3, look.color4, look.color5]
    .slice(0, fabricFlowColorCount[look.style])
    .filter((color) => color !== "transparent")
    .map(tokenColor);

/** A still version of each style in its own colours, as CSS gradients, without WebGL2. */
export const fabricFlowStill = (look: FabricFlowLook): CSSProperties => {
  const [a = "", b = a, c = b] = fabricFlowColors(look);
  const ink = (color: string, share: number) =>
    `color-mix(in oklab, ${color} ${share}%, transparent)`;
  // A crease: nothing on one side of it, brightest on it, and a long fade on the other.
  const crease = (color: string, at: number, fade: number) =>
    `transparent ${at - 0.3}%, ${ink(color, 100)} ${at}%, ${ink(color, 45)} ${at + fade * 0.35}%, transparent ${at + fade}%`;
  const pool = (color: string, share: number, place: string) =>
    `radial-gradient(ellipse ${place}, ${ink(color, share)}, transparent)`;
  const pictures: Record<FabricFlowLook["style"], readonly string[]> = {
    sheen: [
      `linear-gradient(${look.angle - 180}deg, ${crease(a, 6, 14)}, ${crease(b, 30, 16)}, ${crease(c, 55, 14)}, ${crease(a, 78, 16)})`,
    ],
    satin: [
      `radial-gradient(ellipse 60% 40% at 22% 100%, ${crease(a, 0.3, 99)})`,
      `radial-gradient(ellipse 90% 52% at 78% 108%, ${ink(b, 25)} 60%, ${ink(a, 85)} 99%, transparent 100%)`,
      `linear-gradient(transparent 33%, ${ink(c, 45)} 36%, ${ink(b, 30)} 60%, ${ink(a, 20)})`,
    ],
    sliced: [a, b, c].map((color, i) =>
      pool(color, 100, `${64 - i * 8}% 17% at ${22 + i * 28}% ${62 + (i % 2) * 14}%`),
    ),
    veil: [
      `radial-gradient(ellipse 46% 34% at 36% 94%, transparent 60%, ${ink(a, 20)} 80%, ${ink(a, 100)} 99%, transparent 100%)`,
      `linear-gradient(118deg, transparent 50%, ${ink(b, 30)} 62%, transparent 76%)`,
    ],
    bends: [
      `radial-gradient(circle at 50% 125%, transparent 45%, ${ink(a, 60)} 56.6%, ${ink(a, 100)} 57%, transparent 57.3%)`,
      `radial-gradient(circle at 10% -40%, transparent 46%, ${ink(b, 60)} 57.6%, ${ink(b, 100)} 58%, transparent 58.3%)`,
      `radial-gradient(circle at 130% 70%, transparent 48%, ${ink(c, 60)} 59.6%, ${ink(c, 100)} 60%, transparent 60.3%)`,
    ],
    iridescent: [
      `radial-gradient(60% 45% at 25% 30%, ${ink(c, 45)}, transparent)`,
      `radial-gradient(45% 60% at 78% 72%, ${ink(b, 45)}, transparent)`,
      `repeating-linear-gradient(62deg, ${ink(a, 55)}, ${ink(b, 25)} 7%, ${ink(c, 50)} 15%, ${ink(a, 20)} 22%, ${ink(b, 50)} 31%, ${ink(a, 55)} 38%)`,
    ],
    drape: [
      `linear-gradient(97deg, transparent 28%, ${ink(a, 90)} 28.4%, ${ink(b, 25)} 38%, ${ink(a, 70)} 50%, ${ink(b, 15)} 58%, ${ink(a, 95)} 71.6%, transparent 72%)`,
    ],
  };
  return {
    opacity: look.opacity,
    backgroundImage: pictures[look.style].join(", "),
    // The row of bars is cut out of its colours.
    ...(look.style === "sliced"
      ? {
          maskImage: `repeating-linear-gradient(90deg, black 0 ${look.spacing * look.barWidth}px, transparent 0 ${look.spacing}px)`,
        }
      : {}),
  };
};
