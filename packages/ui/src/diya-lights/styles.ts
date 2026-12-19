import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const diyaLightsKeyframes =
  "@keyframes kolam-diya-sway{from{transform:rotate(calc(var(--k-lean)*-1))}to{transform:rotate(var(--k-lean)) scaleY(var(--k-low))}}@keyframes kolam-diya-glow{from{opacity:1}to{opacity:var(--k-dim)}}";

export const diyaLightsStyles = tv({
  slots: {
    root: "group/diya-lights relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10 [container-type:size]",
    lamp: "absolute top-(--k-y) left-(--k-x) size-(--k-size) -translate-x-1/2 -translate-y-full",
    glow: [
      "absolute bottom-[12%] left-1/2 size-[calc(100%*(1.5+3*var(--k-glow)))] -translate-x-1/2 translate-y-[38%] rounded-full",
      "bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--k-color)_55%,transparent),color-mix(in_oklab,var(--k-edge)_22%,transparent)_45%,transparent)]",
    ],
    flame: "absolute bottom-[34%] left-1/2 h-[62%] w-[34%] -translate-x-1/2",
    drop: "absolute bottom-[8%] left-1/2 aspect-square w-full origin-center rounded-full rounded-tl-none [transform:translateX(-50%)_scaleY(1.45)_rotate(45deg)]",
    outer: "bg-[linear-gradient(135deg,var(--k-edge),var(--k-color)_55%)]",
    inner: "w-1/2 bg-[color-mix(in_oklab,var(--k-color)_45%,white)]",
    bowl: [
      "absolute inset-x-[4%] bottom-0 h-[36%] rounded-t-[12%_22%] rounded-b-[50%_90%]",
      "bg-[radial-gradient(circle_at_26%_52%,var(--k-color)_5%,transparent_6%),radial-gradient(circle_at_50%_66%,var(--k-color)_5%,transparent_6%),radial-gradient(circle_at_74%_52%,var(--k-color)_5%,transparent_6%),linear-gradient(color-mix(in_oklab,var(--k-lamp),white_18%),color-mix(in_oklab,var(--k-lamp),black_32%))]",
    ],
    rim: "absolute inset-x-[4%] bottom-[30%] h-[12%] rounded-full bg-[radial-gradient(closest-side,var(--k-color),color-mix(in_oklab,var(--k-lamp),black_25%)_92%)]",
    moves: [
      "animate-[var(--k-way)_calc(var(--duration-ambient)*var(--k-every))_var(--ease-in-out)_infinite_alternate] [animation-delay:calc(var(--duration-ambient)*var(--k-ahead)*-1)]",
      "group-data-paused/diya-lights:[animation-play-state:paused]",
      "group-data-still/diya-lights:animate-none motion-reduce:animate-none",
    ],
  },
});

export interface DiyaLightsProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "karthigai"
   */
  preset?: "karthigai" | "festival-night" | "one-wish" | "temple-steps";
  /** A row along the bottom, or lamps set about the whole box. */
  layout?: "row" | "scatter";
  /** How many lamps there are. */
  count?: number;
  /** How wide a lamp is, in px. */
  size?: number;
  /** How far the light spreads round a flame. */
  glow?: number;
  /** How far a flame sways and dims. */
  sway?: number;
  /** How fast the flames move. Even the fastest change less than once a second. */
  speed?: number;
  /** The flame and its light: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The flame's outer edge. */
  color2?: ColorToken | CssColor;
  /** The clay lamp. */
  lampColor?: ColorToken | CssColor;
  /** How strong the drawing is. */
  strength?: number;

  /** How far the lamps are softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the lamps take to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type DiyaLightsLook = Required<
  Pick<
    DiyaLightsProps,
    | "layout"
    | "count"
    | "size"
    | "glow"
    | "sway"
    | "speed"
    | "color"
    | "color2"
    | "lampColor"
    | "strength"
  >
>;

/** A share from 0 to 1, the same on every render. */
const scatter = (index: number, salt: number) => {
  const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/** One lamp: where its foot is, as shares of the box, its size, and its flame's own pace. */
export interface Lamp {
  x: number;
  y: number;
  size: number;
  /** Half a sway, as a share of the ambient duration, and how far into it the flame starts. */
  every: number;
  ahead: number;
}

/** The lamps, the same on every render, the nearest last. */
export const lampsOf = ({
  layout,
  count,
  size,
  speed,
}: Pick<DiyaLightsLook, "layout" | "count" | "size" | "speed">): Lamp[] =>
  Array.from({ length: Math.round(count) }, (_, index): Lamp => {
    const pace = { every: (0.13 + 0.1 * scatter(index, 1)) / speed, ahead: scatter(index, 2) };
    if (layout === "row") {
      return { x: (index + 0.5) / count, y: 0.95, size, ...pace };
    }
    // Each takes the next place of a sequence that fills the box evenly.
    const [x, y] = [(0.5 + (index + 1) * 0.7548777) % 1, (0.1 + (index + 1) * 0.5698403) % 1];
    return { x: 0.06 + 0.88 * x, y: 0.2 + 0.76 * y, size: size * (0.6 + 0.55 * y), ...pace };
  }).sort((a, b) => a.y - b.y);

/** How far a flame leans and shrinks, and how far its light dims, at the end of a sway. */
export const flameSway = (sway: number) => ({
  lean: 7 * sway,
  low: 1 - 0.14 * sway,
  dim: 1 - 0.3 * sway,
});
