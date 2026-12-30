import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * The gradient is a little narrower than the text and moves by its own width each round, so all
 * three colours show at every moment and it loops without a seam. The pools each wander on a way of their own and
 * end where they began.
 */
export const colourFlowTextKeyframes = [
  "@keyframes kolam-colour-flow{from{background-position:0 0}to{background-position:900% 0}}",
  "@keyframes kolam-colour-pools{0%,100%{background-position:-12% -100%,44% 220%,96% -60%,30% 200%}20%{background-position:2% 150%,50% 60%,112% 180%,72% 240%}40%{background-position:-6% 240%,46% -120%,98% 60%,78% -160%}60%{background-position:4% 20%,56% 140%,108% -140%,26% -200%}80%{background-position:-14% -160%,42% 40%,94% 200%,22% 120%}}",
  "@keyframes kolam-colour-pan{from{background-position:0% 30%}to{background-position:100% 70%}}",
].join("");

/** Which way round the colour wheel to go from one colour to the next. */
export type HueWay = "shorter" | "longer" | "increasing" | "decreasing";
export type HueWays = readonly [HueWay, HueWay, HueWay];

/**
 * What fills the letters, built from the three colours. They blend in oklch, so what lies between
 * two of them is as vivid as they are, each pair the way round the wheel it is given.
 */
export const colourFlowFills = (ways: HueWays) => {
  const colours = ["--k-c1", "--k-c2", "--k-c3"];
  const between = (at: number, share: number) =>
    `color-mix(in oklch ${ways[at]} hue,var(${colours[(at + 1) % 3]}) ${share}%,var(${colours[at]}))`;
  // The way back to the first colour is the shortest leg: in many themes the third is much like it.
  const legs = [38, 38, 24];
  const stops = colours.flatMap((_, at) => {
    const start = at * 38;
    return [0, 25, 50, 75].map(
      (share) => `${between(at, share)} ${start + ((legs[at] ?? 0) * share) / 100}%`,
    );
  });
  // Solid at its heart, and soft all the way to its edge.
  const pool = (colour: string) =>
    `radial-gradient(closest-side,${colour} 35%,color-mix(in oklab,${colour} 55%,transparent) 70%,transparent)`;
  return {
    "--k-flow": `linear-gradient(90deg,${stops.join(",")},var(--k-c1))`,
    "--k-ground": between(0, 50),
    "--k-pools": ["var(--k-c1)", "var(--k-c2)", "var(--k-c3)", between(1, 50)].map(pool).join(","),
  };
};

export const colourFlowTextStyles = tv({
  base: [
    // One plain colour wherever text can't be filled, and in forced colours and print.
    "text-accent-text",
    // The first and last letters can lean out of their line's box, so the fill reaches past it.
    "-mx-[.08em] px-[.08em] [-webkit-box-decoration-break:clone] [box-decoration-break:clone]",
    "supports-[(background-clip:text)_and_(color:color-mix(in_oklch,red,blue))]:bg-clip-text",
    "supports-[(background-clip:text)_and_(color:color-mix(in_oklch,red,blue))]:text-transparent",
    "forced-colors:bg-none! forced-colors:text-[CanvasText]! print:bg-none! print:text-foreground!",
    // Selected words get a colour of their own, or they would vanish into the selection.
    "selection:text-foreground",
    "[animation-duration:calc(var(--duration-ambient,calc(var(--duration-trace)*10))*var(--k-speed,1))] [animation-iteration-count:infinite] [animation-timing-function:linear]",
    "data-paused:[animation-play-state:paused]",
    "data-still:animate-none motion-reduce:animate-none",
  ],
  variants: {
    fill: {
      gradient: "bg-(image:--k-flow) bg-size-[90%_100%] [animation-name:kolam-colour-flow]",
      mesh: "bg-(--k-ground) bg-(image:--k-pools) bg-size-[38%_125%,32%_125%,38%_125%,18%_120%] bg-no-repeat [animation-name:kolam-colour-pools] [animation-timing-function:ease-in-out]",
      image:
        "bg-(image:--k-picture) bg-cover [animation-direction:alternate] [animation-name:kolam-colour-pan] [animation-timing-function:ease-in-out]",
    },
  },
});

/** How long one round of the colours takes at each speed, as a share of --duration-ambient. */
export const colourFlowTextSpeeds: Record<NonNullable<ColourFlowTextProps["speed"]>, number> = {
  slow: 2,
  normal: 1,
  fast: 0.4,
};

export interface ColourFlowTextProps extends ComponentProps<"span"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "silk-road"
   */
  preset?: "silk-road" | "colour-pools" | "festival" | "picture-window";
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * What fills the letters: a drifting gradient, soft pools of colour, or an image.
   * @default "gradient"
   */
  fill?: "gradient" | "mesh" | "image";
  /**
   * The image's address, with `fill="image"`. A little of the text colour is laid over it, so the
   * letters stay readable. Without an image the gradient shows.
   */
  src?: string;
  /**
   * The first colour: a theme colour token, drawn a little nearer the text colour so it reads, or
   * any CSS colour, used as it is.
   * @default "chart-1"
   */
  color1?: ColorToken | CssColor;
  /**
   * The second colour: a theme colour token, drawn a little nearer the text colour so it reads, or
   * any CSS colour, used as it is.
   * @default "chart-2"
   */
  color2?: ColorToken | CssColor;
  /**
   * The third colour: a theme colour token, drawn a little nearer the text colour so it reads, or
   * any CSS colour, used as it is.
   * @default "accent"
   */
  color3?: ColorToken | CssColor;
  /**
   * How fast the colours drift: at normal speed one round takes --duration-ambient.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
}
