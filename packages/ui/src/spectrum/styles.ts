import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const spectrumStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "@container-size pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface SpectrumProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "gopuram-light"
   */
  preset?:
    | "gopuram-light"
    | "dusk-gopuram"
    | "festival-burst"
    | "peacock-fan"
    | "sheesh-mahal"
    | "thikri-wall"
    | "mica-drift"
    | "coloured-bangles"
    | "temple-crystal"
    | "evening-prism";
  /**
   * One huge pyramid of light, a burst of rays seen from inside, a wall of mirror tiles, ribbons of glass splinters, or a beam split by a prism.
   * @default "pyramid"
   */
  style?: "pyramid" | "burst" | "mosaic" | "shards" | "refract";
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
  /**
   * pyramid, burst: how it turns: round its own axis, tipping over in depth, only with the pointer, or not at all.
   * @default "around"
   */
  turn?: "around" | "tumble" | "pointer" | "none";
  /**
   * pyramid, shards: how large the whole drawing is.
   * @default 1
   */
  scale?: number;
  /**
   * pyramid: how tall the pyramid is.
   * @default 1
   */
  height?: number;
  /**
   * pyramid: how wide the pyramid is at its foot.
   * @default 1
   */
  baseWidth?: number;
  /**
   * burst: how close you are to the burst.
   * @default 1
   */
  zoom?: number;
  /**
   * burst: how many even rays there are. 0 leaves them natural, each of its own width.
   * @default 0
   */
  rays?: number;
  /**
   * burst: how wide the rays are.
   * @default 1
   */
  rayWidth?: number;
  /**
   * burst: how large the dark middle is.
   * @default 0.5
   */
  core?: number;
  /**
   * burst: how far the rays curve on their way out.
   * @default 0
   */
  bend?: number;
  /**
   * mosaic: how large the tiles are.
   * @default 1
   */
  tileSize?: number;
  /**
   * mosaic: how wide the dark seams are, as a share of a tile.
   * @default 0.08
   */
  gap?: number;
  /**
   * mosaic: how round the corners of the tiles are.
   * @default 0.15
   */
  roundness?: number;
  /**
   * mosaic: how bright and wide the bevelled edges are.
   * @default 0.5
   */
  bevel?: number;
  /**
   * mosaic: turns the whole wall, in degrees.
   * @default 0
   */
  rotation?: number;
  /**
   * mosaic: how unevenly the tiles lean, so each reflects another piece of the scene.
   * @default 0.5
   */
  scatter?: number;
  /**
   * mosaic: how far the tiles near the pointer tilt toward it.
   * @default 1
   */
  tileTilt?: number;
  /**
   * mosaic: how far the reflected scene curls.
   * @default 0.5
   */
  swirl?: number;
  /**
   * mosaic: how much small waves bend the reflected scene.
   * @default 0.3
   */
  ripple?: number;
  /**
   * pyramid, mosaic: how often the colours or the folds repeat.
   * @default 1
   */
  bands?: number;
  /**
   * mosaic, refract: how soft the folds are, or how softly the colours of the fan meet.
   * @default 0.3
   */
  softness?: number;
  /**
   * mosaic: what is printed on the tiles.
   * @default "none"
   */
  print?: "none" | "glyphs" | "dots";
  /**
   * mosaic: how large the print on a tile is.
   * @default 1
   */
  printSize?: number;
  /**
   * shards: how many splinters there are.
   * @default 1300
   */
  count?: number;
  /**
   * shards: how large the splinters are.
   * @default 1
   */
  shardSize?: number;
  /**
   * shards: what the splinters are made of.
   * @default "glass"
   */
  material?: "glass" | "chrome";
  /**
   * shards: where in the box the ribbons run.
   * @default "full"
   */
  placement?: "full" | "left" | "right" | "center";
  /**
   * shards, refract: how far the splinters or the fan of colours spread.
   * @default 1
   */
  spread?: number;
  /**
   * burst, shards: how far the rays or the ribbons wind.
   * @default 0.3
   */
  twist?: number;
  /**
   * shards: how far the ribbons swell and sway.
   * @default 1
   */
  billow?: number;
  /**
   * refract: where across the box the prism stands.
   * @default 0.5
   */
  position?: number;
  /**
   * shards: small survey marks that float among the splinters.
   * @default "plus"
   */
  markers?: "plus" | "dots" | "none";
  /**
   * The first colour: a theme colour, or any CSS colour.
   * @default "chart-2"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour, or `transparent` to leave it out.
   * @default "chart-3"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` to leave it out.
   * @default "chart-5"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * The fourth colour, or `transparent` to leave it out.
   * @default "accent"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * The fifth colour, or `transparent` to leave it out.
   * @default "chart-4"
   */
  color5?: "transparent" | ColorToken | CssColor;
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
   * mosaic: which of the colours tint the mirror: all, the warm or the cool ones, or a faint pearl.
   * @default "full"
   */
  range?: "full" | "warm" | "cool" | "pearl";
  /**
   * mosaic: the colour of the brightest parts of a tile.
   * @default "foreground"
   */
  tileColor?: ColorToken | CssColor;
  /**
   * mosaic: the colour of the bevelled edges and of the print.
   * @default "foreground"
   */
  metalColor?: ColorToken | CssColor;
  /**
   * How bright it is, or how strong its ink on a light ground.
   * @default 1
   */
  brightness?: number;
  /**
   * pyramid, burst, shards: how much light spills from it.
   * @default 0.4
   */
  glow?: number;
  /**
   * mosaic: how many small glints come and go.
   * @default 0.5
   */
  glitter?: number;
  /**
   * mosaic: how strong the light is that slides over the wall.
   * @default 0.5
   */
  sheen?: number;
  /**
   * shards: how much the ribbons behind blur.
   * @default 1
   */
  depthBlur?: number;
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
   * How far it is moved across, as a share of the box.
   * @default 0
   */
  offsetX?: number;
  /**
   * How far it is moved down, as a share of the box.
   * @default 0
   */
  offsetY?: number;
  /**
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * burst: how fast the light runs out along the rays.
   * @default 1
   */
  flow?: number;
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
   * How long it takes to catch up with the pointer, in seconds.
   * @default 0.1
   */
  catchUp?: number;
  /**
   * shards: how far the view follows the pointer.
   * @default 1
   */
  lean?: number;
  /**
   * shards: press and hold gathers the splinters into a swirl.
   * @default true
   */
  holdToGather?: boolean;
  /**
   * A click sends light through it, or turns its tiles over.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * It opens when it first shows, rather than being there.
   * @default true
   */
  entrance?: boolean;
  /**
   * Picks the arrangement. The same seed always gives the same one.
   * @default 108
   */
  seed?: number;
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
export type SpectrumLook = Required<
  Omit<
    SpectrumProps,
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
export const spectrumDefaults: SpectrumLook = {
  style: "pyramid",
  quality: "medium",
  turn: "around",
  scale: 1,
  height: 1,
  baseWidth: 1,
  zoom: 1,
  rays: 0,
  rayWidth: 1,
  core: 0.5,
  bend: 0,
  tileSize: 1,
  gap: 0.08,
  roundness: 0.15,
  bevel: 0.5,
  rotation: 0,
  scatter: 0.5,
  tileTilt: 1,
  swirl: 0.5,
  ripple: 0.3,
  bands: 1,
  softness: 0.3,
  print: "none",
  printSize: 1,
  count: 1300,
  shardSize: 1,
  material: "glass",
  placement: "full",
  spread: 1,
  twist: 0.3,
  billow: 1,
  position: 0.5,
  markers: "plus",
  color: "chart-2",
  color2: "chart-3",
  color3: "chart-5",
  color4: "accent",
  color5: "chart-4",
  hueShift: 0,
  saturation: 1,
  range: "full",
  tileColor: "foreground",
  metalColor: "foreground",
  brightness: 1,
  glow: 0.4,
  glitter: 0.5,
  sheen: 0.5,
  depthBlur: 1,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  offsetX: 0,
  offsetY: 0,
  speed: 1,
  flow: 1,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  catchUp: 0.1,
  lean: 1,
  holdToGather: true,
  clickEffect: true,
  entrance: true,
  seed: 108,
};

/** The colours in use, as CSS values. A mirror also has the colours of its tiles and their edges. */
export const spectrumColors = (look: SpectrumLook): string[] =>
  [look.color, look.color2, look.color3, look.color4, look.color5]
    .filter((color) => color !== "transparent")
    .concat(look.style === "mosaic" ? [look.tileColor, look.metalColor] : [])
    .map(tokenColor);

/** A still version of each style in its own colours, without WebGL2. */
export const spectrumStill = (look: SpectrumLook): CSSProperties => {
  const colors = spectrumColors(look);
  const hue = (at: number) => colors[at % colors.length] ?? "";
  const fade = (at: number, share: number) =>
    `color-mix(in oklab, ${hue(at)} ${share}%, transparent)`;
  const stills: Record<SpectrumLook["style"], CSSProperties> = {
    pyramid: {
      background: `linear-gradient(transparent 76%, ${hue(3)} 78% 82%, transparent 86%), conic-gradient(from 130deg at 50% 8%, transparent, ${[0, 1, 2, 3, 4, 3, 2, 1, 0].map((i) => fade(i, 75)).join(", ")}, transparent 100deg)`,
      maskImage: "linear-gradient(transparent 5%, black 80%, black 82%, transparent 87%)",
    },
    burst: {
      background: `conic-gradient(${Array.from({ length: 25 }, (_, i) => (i % 2 ? fade((i - 1) / 2, 80) : "transparent")).join(", ")})`,
      maskImage: "radial-gradient(circle, transparent 8%, black 60%)",
    },
    mosaic: {
      background: `linear-gradient(115deg, ${[0, 1, 2, 3, 4].map((i) => `color-mix(in oklab, ${hue(i)} 40%, ${tokenColor(look.tileColor)}), color-mix(in oklab, ${tokenColor(look.tileColor)} 15%, transparent)`).join(", ")})`,
      maskImage:
        "linear-gradient(90deg, black 92%, transparent 92%), linear-gradient(black 92%, transparent 92%)",
      maskSize: "8cqmin 8cqmin, 8cqmin 8cqmin",
      maskComposite: "intersect",
    },
    shards: {
      background: `linear-gradient(160deg, transparent 38%, ${fade(0, 80)} 46%, ${hue(1)} 50%, transparent 58%), linear-gradient(20deg, transparent 40%, ${fade(2, 60)} 50%, transparent 56%)`,
      maskImage: "repeating-linear-gradient(150deg, black 0 3px, transparent 4px 14px)",
    },
    refract: {
      background: `conic-gradient(from 68deg at 52% 50%, ${[0, 1, 2, 3, 4].map((i) => `${hue(i)} ${i * 9 + 2}deg ${i * 9 + 8}deg`).join(", ")}, transparent 46deg), linear-gradient(transparent 49.6%, var(--foreground) 49.7% 50.3%, transparent 50.4%) 0 0 / 50% 100% no-repeat`,
    },
  };
  return { ...stills[look.style], opacity: look.opacity };
};
