import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const logoLightStyles = tv({
  slots: {
    root: "relative isolate inline-block max-w-full select-none text-foreground",
    /** The logo itself, which every style ends as and falls back to. */
    logo: "block [&_svg]:block [&_svg]:h-auto [&_svg]:w-full [&_svg]:max-w-full",
    word: "block whitespace-nowrap font-semibold leading-tight",
    /** Marks where the letters stand, for the drawing to stand on the same line. */
    foot: "inline-block size-0",
    /** A second copy of the logo as bare lines, for the pen to draw. */
    lines:
      "pointer-events-none absolute inset-0 block [&_*]:fill-none! [&_*]:stroke-(--logo-ink)! [&_*]:[stroke-linecap:round] [&_*]:[stroke-linejoin:round] [&_*]:[stroke-width:var(--logo-pen)]! [&_svg]:overflow-visible",
    /** The words as lines, from the start of the line the words stand on. One with no size isn't drawn. */
    letters: "-me-px inline size-px align-baseline",
    /** Room round the soft copy, so its blur isn't cut off at the logo's edge. */
    melted: "pointer-events-none absolute -inset-10 block p-10",
    /** The drawing may spill past the logo: light has a halo, and jelly is pulled. */
    canvas: "pointer-events-none absolute block max-w-none",
  },
  variants: {
    hidden: { true: { logo: "opacity-0" } },
    words: { false: { lines: "[&_svg]:block [&_svg]:h-auto [&_svg]:w-full" } },
    /** Dimmed, so the current is what shines. */
    dims: { true: { logo: "opacity-25" } },
    /** The logo comes in softly under the current that has just begun to run round it. */
    fades: { true: { logo: "transition-opacity duration-slower ease-standard" } },
  },
});

/** `style` picks the look here, so the logo takes its inline styles from a class instead. */
export interface LogoLightProps
  extends Omit<ComponentProps<"div">, "style" | "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "pen-stroke"
   */
  preset?:
    | "pen-stroke"
    | "night-sign"
    | "loose-wire"
    | "temple-bell"
    | "brass-lamp"
    | "milk-sweet"
    | "steamed-window";
  /** The logo: an SVG element, or a component that draws one. Shapes in `currentColor` take the text's. */
  svg?: ReactNode;
  /**
   * Words to draw in the page's own font, in place of a logo.
   * @default ""
   */
  text?: string;
  /**
   * What the logo is called, for screen readers. Left out, it is the words of `text`.
   * @default "Logo"
   */
  label?: string;
  /**
   * What it does: a pen draws its lines on, it lights as a neon tube, a current runs along its
   * edge, metal pours through it, it is soft enough to press and pull, or it melts under the
   * pointer.
   * @default "trace"
   */
  style?: "trace" | "glow" | "spark" | "liquid" | "jelly" | "blur";
  /**
   * The colour of its light: a theme colour, such as "chart-2", or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour it turns to.
   * @default "chart-2"
   */
  color2?: ColorToken | CssColor;
  /**
   * How much it does, from 0 to 2.
   * @default 1
   */
  strength?: number;
  /**
   * How far round the pointer it answers, in px.
   * @default 100
   */
  radius?: number;
  /**
   * How fast it draws itself on and moves: 2 is twice as fast.
   * @default 1
   */
  speed?: number;
  /**
   * It draws itself on when it first comes into view.
   * @default true
   */
  intro?: boolean;
}

/** What the drawing reads, with every setting filled in. */
export type LogoLightLook = Required<
  Pick<LogoLightProps, "style" | "color" | "color2" | "strength" | "radius" | "speed" | "intro">
>;

export const logoLightDefaults: LogoLightLook = {
  style: "trace",
  color: "accent",
  color2: "chart-2",
  strength: 1,
  radius: 100,
  speed: 1,
  intro: true,
};

/** The least and the most of each number. */
export const logoLightLimits: Readonly<Record<string, readonly [number, number]>> = {
  strength: [0, 2],
  radius: [10, 600],
  speed: [0.1, 4],
};
