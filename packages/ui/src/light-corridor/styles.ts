import type { ComponentProps, CSSProperties } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";

export const lightCorridorStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0",
  },
});

/** `style` picks the look here, so the box takes its inline styles from a class instead. */
export interface LightCorridorProps extends Omit<ComponentProps<"div">, "style" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "pillared-hall"
   */
  preset?:
    | "pillared-hall"
    | "silk-loom"
    | "temple-flare"
    | "conch"
    | "river-whirl"
    | "chakra"
    | "monsoon-dome"
    | "meteor-night"
    | "marigold-shower"
    | "ghat-road"
    | "coast-highway"
    | "festival-street";
  /**
   * A tube of fine fibres with pulses of light, arms of light that wind into the dark, streaks that fall inside a dome, or the trails of traffic on a night road.
   * @default "corridor"
   */
  style?: "corridor" | "spiral" | "fall" | "road";
  /**
   * How large the drawing is.
   * @default 1
   */
  scale?: number;
  /**
   * corridor: how many fibres there are. spiral: how many arms each layer has, at most 12.
   * @default 56
   */
  lines?: number;
  /**
   * spiral: how many layers lie one behind another.
   * @default 3
   */
  layers?: number;
  /**
   * spiral: how many times each arm winds round.
   * @default 1.5
   */
  twist?: number;
  /**
   * spiral: which way the arms wind in.
   * @default "right"
   */
  turn?: "right" | "left";
  /**
   * road: how the road runs to the horizon.
   * @default "winding"
   */
  curve?: "winding" | "straight" | "gentle" | "hills" | "sharp";
  /**
   * How far the fibres turn on their way in, the arms stray from an even spiral, or the road swings. Below 0 it goes the other way.
   * @default 1
   */
  bend?: number;
  /**
   * corridor, spiral: how thick the lines are.
   * @default 1
   */
  lineWidth?: number;
  /**
   * corridor: how far the fibres waver.
   * @default 0.3
   */
  waviness?: number;
  /**
   * corridor: where the far end is across the box.
   * @default 0.5
   */
  centerX?: number;
  /**
   * corridor: where the far end is down the box.
   * @default 0.5
   */
  centerY?: number;
  /**
   * corridor: how far the fibres differ in brightness.
   * @default 0.6
   */
  variety?: number;
  /**
   * spiral: how far apart the layers are. fall: how far the streaks differ in size, as near and far ones do.
   * @default 0.5
   */
  depth?: number;
  /**
   * fall: how many streaks are in view.
   * @default 150
   */
  count?: number;
  /**
   * fall: how crowded the middle is. At 1 they are spread evenly.
   * @default 1
   */
  density?: number;
  /**
   * fall: how thick the streaks are.
   * @default 1
   */
  streakWidth?: number;
  /**
   * fall: how long the streaks are.
   * @default 1
   */
  streakLength?: number;
  /**
   * fall: how far the streaks bend outward as they come closer.
   * @default 1
   */
  zoom?: number;
  /**
   * road: how many bundles of trails each side has.
   * @default 3
   */
  lanes?: number;
  /**
   * road: how wide the road is.
   * @default 1
   */
  roadWidth?: number;
  /**
   * road: how wide the dark strip between its two sides is.
   * @default 0.3
   */
  middleWidth?: number;
  /**
   * road: how many trails there are.
   * @default 60
   */
  trailCount?: number;
  /**
   * road: how long the trails are.
   * @default 1
   */
  trailLength?: number;
  /**
   * road: how thick the trails are.
   * @default 1
   */
  lightSize?: number;
  /**
   * road: how many posts stand on each shoulder.
   * @default 5
   */
  poles?: number;
  /**
   * road: how tall the posts are.
   * @default 1
   */
  poleHeight?: number;
  /**
   * road: how wide the view is.
   * @default 1
   */
  view?: number;
  /**
   * The first colour of the light, or of the traffic on the left.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The second colour, or the other one of the traffic on the left.
   * @default "chart-4"
   */
  color2?: "transparent" | ColorToken | CssColor;
  /**
   * The third colour, or `transparent` to leave it out.
   * @default "chart-5"
   */
  color3?: "transparent" | ColorToken | CssColor;
  /**
   * The fourth colour, or `transparent` to leave it out.
   * @default "transparent"
   */
  color4?: "transparent" | ColorToken | CssColor;
  /**
   * The fifth colour, or `transparent` to leave it out.
   * @default "transparent"
   */
  color5?: "transparent" | ColorToken | CssColor;
  /**
   * corridor: the fibres at rest.
   * @default "muted-foreground"
   */
  lineColor?: "muted-foreground" | "faint-foreground" | "border" | ColorToken | CssColor;
  /**
   * corridor: the hot body of each pulse.
   * @default "foreground"
   */
  pulseColor?: ColorToken | CssColor;
  /**
   * corridor: the wall behind the fibres.
   * @default "accent"
   */
  wallColor?: ColorToken | CssColor;
  /**
   * fall: the glow at the top.
   * @default "accent"
   */
  skyColor?: ColorToken | CssColor;
  /**
   * road: the traffic on the right.
   * @default "chart-2"
   */
  oncomingColor?: ColorToken | CssColor;
  /**
   * road: the sheen of the ground.
   * @default "muted-foreground"
   */
  roadColor?: "muted-foreground" | "faint-foreground" | "border" | ColorToken | CssColor;
  /**
   * road: the posts.
   * @default "chart-4"
   */
  poleColor?: ColorToken | CssColor;
  /**
   * How bright the light is.
   * @default 1
   */
  brightness?: number;
  /**
   * How far the bright parts spill their light.
   * @default 0.5
   */
  glow?: number;
  /**
   * corridor: how softly a pulse ends.
   * @default 0.5
   */
  pulseSoftness?: number;
  /**
   * corridor: how much of the wall behind the fibres shows.
   * @default 0
   */
  wallOpacity?: number;
  /**
   * corridor: how far in from the edges of the box the fibres start.
   * @default 0.1
   */
  nearFade?: number;
  /**
   * corridor: how soon the fibres fade toward the far end.
   * @default 0.5
   */
  farFade?: number;
  /**
   * spiral: how far out of focus the nearest layer is.
   * @default 0.5
   */
  depthBlur?: number;
  /**
   * spiral: how many of the colours each arm runs through.
   * @default 0.6
   */
  colorSpread?: number;
  /**
   * fall: how hot the point of each streak is.
   * @default 0.5
   */
  headGlow?: number;
  /**
   * fall: how far the streaks brighten and dim.
   * @default 0.3
   */
  twinkle?: number;
  /**
   * fall: how strong the glow at the top is.
   * @default 0.4
   */
  skyGlow?: number;
  /**
   * road: how strong the sheen of the ground is.
   * @default 0.3
   */
  roadOpacity?: number;
  /**
   * road: how clearly the wet ground mirrors the light.
   * @default 0.5
   */
  reflections?: number;
  /**
   * road: how many specks hang in the light.
   * @default 0.2
   */
  dust?: number;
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
   * How fast it moves. 0 stops it.
   * @default 1
   */
  speed?: number;
  /**
   * corridor: how many pulses run at a time.
   * @default 30
   */
  pulseCount?: number;
  /**
   * corridor: how long the pulses are.
   * @default 1
   */
  pulseLength?: number;
  /**
   * corridor: how thick the pulses are.
   * @default 1
   */
  pulseWidth?: number;
  /**
   * corridor: how fast the pulses run.
   * @default 1
   */
  pulseSpeed?: number;
  /**
   * corridor: which way the pulses run.
   * @default "inward"
   */
  travel?: "inward" | "outward";
  /**
   * corridor: how far the far end drifts.
   * @default 0.4
   */
  sway?: number;
  /**
   * spiral: how strong the bright streaks that race along the arms are.
   * @default 1
   */
  streaks?: number;
  /**
   * spiral: how fast the arms turn. Below 0 they turn the other way.
   * @default 1
   */
  spin?: number;
  /**
   * spiral: how fast the colours run along the arms.
   * @default 0.3
   */
  colorSpeed?: number;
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
   * road: how far the view turns toward the pointer.
   * @default 0.5
   */
  steer?: number;
  /**
   * fall: how far the streaks bend round the pointer.
   * @default 0.5
   */
  lens?: number;
  /**
   * A click sends light through it.
   * @default true
   */
  clickEffect?: boolean;
  /**
   * fall: press and hold stretches the streaks into long lines.
   * @default true
   */
  holdToRush?: boolean;
  /**
   * road: how far press and hold widens the view and stretches the trails. 0 turns it off.
   * @default 1
   */
  rush?: number;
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
  /**
   * How finely it is drawn. It comes down by itself where the graphics card can't keep up.
   * @default "medium"
   */
  quality?: "medium" | "low" | "high";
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
export type LightCorridorLook = Required<
  Omit<
    LightCorridorProps,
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
export const lightCorridorDefaults: LightCorridorLook = {
  style: "corridor",
  scale: 1,
  lines: 56,
  layers: 3,
  twist: 1.5,
  turn: "right",
  curve: "winding",
  bend: 1,
  lineWidth: 1,
  waviness: 0.3,
  centerX: 0.5,
  centerY: 0.5,
  variety: 0.6,
  depth: 0.5,
  count: 150,
  density: 1,
  streakWidth: 1,
  streakLength: 1,
  zoom: 1,
  lanes: 3,
  roadWidth: 1,
  middleWidth: 0.3,
  trailCount: 60,
  trailLength: 1,
  lightSize: 1,
  poles: 5,
  poleHeight: 1,
  view: 1,
  color: "accent",
  color2: "chart-4",
  color3: "chart-5",
  color4: "transparent",
  color5: "transparent",
  lineColor: "muted-foreground",
  pulseColor: "foreground",
  wallColor: "accent",
  skyColor: "accent",
  oncomingColor: "chart-2",
  roadColor: "muted-foreground",
  poleColor: "chart-4",
  brightness: 1,
  glow: 0.5,
  pulseSoftness: 0.5,
  wallOpacity: 0,
  nearFade: 0.1,
  farFade: 0.5,
  depthBlur: 0.5,
  colorSpread: 0.6,
  headGlow: 0.5,
  twinkle: 0.3,
  skyGlow: 0.4,
  roadOpacity: 0.3,
  reflections: 0.5,
  dust: 0.2,
  grain: 0,
  edgeFade: 0,
  opacity: 1,
  speed: 1,
  pulseCount: 30,
  pulseLength: 1,
  pulseWidth: 1,
  pulseSpeed: 1,
  travel: "inward",
  sway: 0.4,
  streaks: 1,
  spin: 1,
  colorSpeed: 0.3,
  followPointer: true,
  pointerPull: 1,
  pointerSize: 1,
  steer: 0.5,
  lens: 0.5,
  clickEffect: true,
  holdToRush: true,
  rush: 1,
  entrance: true,
  seed: 108,
  quality: "medium",
};

/** The colours in use, as CSS values: those the light runs through, then the style's own. */
export const lightCorridorColors = (look: LightCorridorLook): string[] => {
  const own: Record<LightCorridorLook["style"], string[]> = {
    corridor: [look.lineColor, look.pulseColor, look.wallColor],
    spiral: [],
    fall: [look.skyColor],
    road: [look.oncomingColor, look.roadColor, look.poleColor],
  };
  return [look.color, look.color2, look.color3, look.color4, look.color5]
    .filter((color) => color !== "transparent")
    .concat(own[look.style])
    .map(tokenColor);
};

type Place = readonly [x: number, y: number];

/** Cuts a box down to thin, tapering lines: each runs through its places, in percent of the box. */
const cutOut = (lines: readonly { at: readonly Place[]; width: number }[]): string => {
  const show = ([x, y]: Place) => `${x.toFixed(2)}% ${y.toFixed(2)}%`;
  // One outline goes from the middle to each line, round it and back the same way.
  const points = lines.flatMap(({ at, width }): Place[] => {
    const round = at.map(([x, y], i): Place => {
      const half = (width * i) / at.length / 2;
      return [x + half * 0.6, y + half];
    });
    return [[50, 50], ...at, ...round.reverse(), at[0] ?? [50, 50], [50, 50]];
  });
  return `polygon(nonzero, ${points.map(show).join(", ")})`;
};

function many<T>(count: number, make: (index: number) => T) {
  return Array.from({ length: count }, (_, index) => make(index));
}

/** A still version of each style in its own colours, without WebGL2. */
export const lightCorridorStill = (look: LightCorridorLook): CSSProperties => {
  const [first = "", second = first, third = second] = lightCorridorColors(look);
  const middle: Place = [look.centerX * 100, look.centerY * 100];
  const round = (angle: number, far: number, [x, y]: Place = [50, 50]): Place => [
    x + Math.cos(angle) * far,
    y + Math.sin(angle) * far * 1.3,
  ];
  const stills: Record<LightCorridorLook["style"], () => CSSProperties> = {
    corridor: () => ({
      background: `conic-gradient(${first}, ${second}, ${third}, ${first})`,
      clipPath: cutOut(
        many(28, (i) => ({
          at: many(9, (s) => round(i * 0.2244 - s * 0.11 * look.bend, 11 + s * s * 1.1, middle)),
          width: i % 4 ? 0.25 : 0.9,
        })),
      ),
    }),
    spiral: () => ({
      background: `conic-gradient(${first}, ${second}, ${third}, ${first})`,
      clipPath: cutOut(
        many(Math.min(12, look.lines), (i) => ({
          at: many(40, (s) =>
            round(
              (i / Math.min(12, look.lines)) * 6.283 +
                (look.turn === "left" ? -1 : 1) * look.twist * s * 0.16,
              4 * 1.085 ** s,
            ),
          ),
          width: 1.2,
        })),
      ),
    }),
    fall: () => ({
      background: `linear-gradient(transparent, ${first}, ${second})`,
      clipPath: cutOut(
        many(60, (i) => {
          const x = ((i * 0.7549) % 1) * 2 - 1;
          const foot = 12 + ((i * 0.5698) % 1) * 86;
          const u = x / Math.cosh(foot * 0.019);
          return {
            at: many(6, (s) => {
              const y = foot - (5 - s) * (2 + 2.4 * Math.abs(x));
              return [50 + 54 * u * Math.cosh(y * 0.019), y] as const;
            }),
            width: 0.35,
          };
        }),
      ),
    }),
    road: () => ({
      background: `linear-gradient(90deg, ${first}, ${second} 48%, ${tokenColor(look.oncomingColor)} 52%)`,
      clipPath: cutOut(
        many(14, (i) => ({
          at: many(18, (s) => {
            const q = (s / 17) ** 2;
            const bend = look.curve === "straight" ? 0 : Math.sin(s * 0.42) * 14 * (1 - s / 24);
            const x = (i < 7 ? -1 : 1) * (6 + (i % 7) * 6);
            return [50 + bend * look.bend + x * q, 34 + 66 * q] as const;
          }),
          width: 0.9,
        })),
      ),
    }),
  };
  return { ...stills[look.style](), opacity: look.opacity };
};
