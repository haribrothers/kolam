import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/**
 * The gradient repeats every three widths, so moving it by one repeat loops without a seam. The
 * pools each wander on a way of their own and meet where they began.
 */
export const colourFlowTextKeyframes = [
  "@keyframes kolam-colour-flow{from{background-position:0 0}to{background-position:150% 0}}",
  "@keyframes kolam-colour-pools{0%,100%{background-position:0% 20%,100% 80%,50% 0%,0 0}25%{background-position:60% 90%,40% 10%,100% 60%,0 0}50%{background-position:100% 30%,0% 60%,30% 100%,0 0}75%{background-position:30% 0%,80% 100%,0% 40%,0 0}}",
  "@keyframes kolam-colour-pan{from{background-position:50% 0%}to{background-position:50% 100%}}",
].join("");

export const colourFlowTextStyles = tv({
  base: [
    // One plain colour wherever text can't be filled, and in forced colours and print.
    "text-accent-text [box-decoration-break:clone]",
    "supports-[background-clip:text]:bg-clip-text supports-[background-clip:text]:text-transparent",
    "forced-colors:bg-none! forced-colors:text-[CanvasText]! print:bg-none! print:text-foreground!",
    // Selected words get a colour of their own, or they would vanish into the selection.
    "selection:text-foreground",
    "[animation-duration:calc(var(--duration-ambient)*var(--k-speed,1))] [animation-iteration-count:infinite] [animation-timing-function:linear]",
    "data-paused:[animation-play-state:paused]",
    "data-still:animate-none motion-reduce:animate-none",
  ],
  variants: {
    fill: {
      gradient:
        "bg-[linear-gradient(100deg_in_oklab,var(--k-c1),var(--k-c2),var(--k-c3),var(--k-c1))] bg-size-[300%_100%] [animation-name:kolam-colour-flow]",
      mesh: [
        "bg-[radial-gradient(closest-side,var(--k-c1),transparent),radial-gradient(closest-side,var(--k-c2),transparent),radial-gradient(closest-side,var(--k-c3),transparent),linear-gradient(100deg_in_oklab,var(--k-c1),var(--k-c2),var(--k-c3))]",
        "bg-size-[70%_260%,80%_300%,60%_240%,100%_100%] bg-no-repeat [animation-name:kolam-colour-pools] [animation-timing-function:ease-in-out]",
      ],
      image:
        "bg-[image:var(--k-image)] bg-cover [animation-direction:alternate] [animation-name:kolam-colour-pan] [animation-timing-function:ease-in-out]",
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
  /** The image's address, with `fill="image"`. Without one the gradient shows. */
  src?: string;
  /**
   * The first colour: a theme colour token, or any CSS colour.
   * @default "chart-1"
   */
  color1?: ColorToken | CssColor;
  /**
   * The second colour: a theme colour token, or any CSS colour.
   * @default "chart-2"
   */
  color2?: ColorToken | CssColor;
  /**
   * The third colour: a theme colour token, or any CSS colour.
   * @default "accent"
   */
  color3?: ColorToken | CssColor;
  /**
   * How fast the colours drift: at normal speed one round takes --duration-ambient.
   * @default "normal"
   */
  speed?: "slow" | "normal" | "fast";
}
