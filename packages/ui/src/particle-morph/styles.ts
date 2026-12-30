import type { ComponentProps, ReactElement } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const particleMorphStyles = tv({
  slots: {
    root: "flex w-full flex-col items-center gap-4",
    stage:
      "relative isolate aspect-4/3 w-full select-none overflow-hidden rounded-card outline-none focus-visible:shadow-focus-ring",
    canvas: "absolute inset-0 select-none",
    // The finished shape in one colour, until there is a script to draw it in dots.
    plain:
      "absolute inset-[7%] flex items-center justify-center text-center font-semibold text-7xl [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]",
    still: "absolute inset-0 size-full",
    controls: "flex flex-wrap items-center justify-center gap-3",
  },
  variants: {
    live: { true: { stage: "touch-pan-y cursor-pointer" } },
    ready: { true: { still: "invisible" }, false: { canvas: "invisible" } },
  },
});

/** The settings that change how the particles look and move. */
export interface ParticleLook {
  count: number;
  intro: "gather" | "powder" | "swirl" | "sweep" | "none";
  duration: number;
  stagger: number;
  mark: "pulli" | "square" | "stroke";
  size: number;
  density: number;
  repelRadius: number;
  repel: number;
  burst: number;
  drift: number;
  depth: number;
  glow: boolean;
  color: ColorToken | CssColor;
  highlightColor: ColorToken | CssColor;
  blend: "motion" | "across";
  autoplay: number;
}

export const particleDefaults: ParticleLook = {
  count: 4000,
  intro: "gather",
  duration: 1.4,
  stagger: 0.5,
  mark: "pulli",
  size: 2,
  density: 4,
  repelRadius: 96,
  repel: 50,
  burst: 1,
  drift: 0.6,
  depth: 0.4,
  glow: false,
  color: "foreground",
  highlightColor: "accent",
  blend: "motion",
  autoplay: 0,
};

/** The least and the most of each number that isn't from 0 to 1. */
export const particleLimits = {
  count: [200, 12000],
  duration: [0.2, 6],
  stagger: [0, 3],
  size: [1, 5],
  density: [2, 8],
  repelRadius: [0, 240],
  repel: [0, 100],
  burst: [0, 2],
  drift: [0, 3],
  autoplay: [0, 60],
} as const;

/** A shape: an SVG element, its markup, or the address of a picture with a clear background. */
export type ParticleShape = string | ReactElement;

export interface ParticleMorphProps
  extends Omit<ComponentProps<"div">, "children" | "color">,
    Partial<ParticleLook> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "lotus-to-lamp"
   */
  preset?: "lotus-to-lamp" | "powder-word" | "ember-word" | "woven-strokes";
  /** What it shows, for screen readers. A word is its own label. */
  label?: string;
  /**
   * What the particles make: a shape, or the short word in `text`.
   * @default "shape"
   */
  source?: "shape" | "text";
  /** The shape. An SVG element, its markup, or the address of a picture with a clear background. */
  shape?: ParticleShape;
  /** Several shapes to go between, in place of `shape`. By default a lotus and an oil lamp. */
  shapes?: readonly ParticleShape[];
  /**
   * The word, for `source="text"`. Short ones read best.
   * @default "Kolam"
   */
  text?: string;
  /** Which of `shapes` shows, from 0. Without it the item keeps count itself. */
  active?: number;
  /** Called when a step, by itself or with the button, goes to another shape. */
  onActiveChange?: (active: number) => void;
  /**
   * How many particles there are: half as many where the pointer is a finger.
   * @default 4000
   */
  count?: number;
  /**
   * How they first arrive: out of a cloud, falling as powder, swirling in, put down behind a
   * moving line, or already there.
   * @default "gather"
   */
  intro?: "gather" | "powder" | "swirl" | "sweep" | "none";
  /**
   * How long each one travels, in seconds.
   * @default 1.4
   */
  duration?: number;
  /**
   * How long the last one waits before it sets off, in seconds.
   * @default 0.5
   */
  stagger?: number;
  /**
   * What each particle is: a dot, a square, or a short stroke that lies along the shape.
   * @default "pulli"
   */
  mark?: "pulli" | "square" | "stroke";
  /**
   * How large each one is, in px.
   * @default 2
   */
  size?: number;
  /**
   * How far apart the dots of a word are, in px. They move apart where `count` is too low for it.
   * @default 4
   */
  density?: number;
  /**
   * How far from the pointer they part, in px.
   * @default 96
   */
  repelRadius?: number;
  /**
   * How hard the pointer pushes them.
   * @default 50
   */
  repel?: number;
  /**
   * How hard a click bursts them outward.
   * @default 1
   */
  burst?: number;
  /**
   * How far they wander at rest, in px.
   * @default 0.6
   */
  drift?: number;
  /**
   * How much nearer some are than others, which shows in their size and as they travel.
   * @default 0.4
   */
  depth?: number;
  /**
   * Gives each one a soft light round it.
   * @default false
   */
  glow?: boolean;
  /**
   * Their colour: a theme token or any CSS colour.
   * @default "foreground"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour of one in six, and of those the pointer moves.
   * @default "accent"
   */
  highlightColor?: ColorToken | CssColor;
  /**
   * How the two colours meet: by movement, or from one side of the shape to the other.
   * @default "motion"
   */
  blend?: "motion" | "across";
  /**
   * Seconds each of `shapes` stays before the next. 0 is off.
   * @default 0
   */
  autoplay?: number;
}

// The two shapes Kolam's particles know by themselves: a lotus and an oil lamp, each drawn for this
// as one flat silhouette with gaps where its parts meet, so it reads at once in dots alone.

const svg = (inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${inside}</svg>`;

/** One petal from its foot to its tip, leaning `turn` degrees. */
const petal = (turn: number, long: number, wide: number) => {
  const tip = 92 - long;
  return `<path transform="rotate(${turn} 60 92)" d="M60 92C${60 - wide * 1.15} ${92 - long * 0.3} ${60 - wide} ${tip + long * 0.26} 60 ${tip}C${60 + wide} ${tip + long * 0.26} ${60 + wide * 1.15} ${92 - long * 0.3} 60 92Z"/>`;
};
/** The petals from the front one back, each pair a little lower and further out. */
const rows = [
  petal(0, 70, 17),
  petal(-31, 66, 15) + petal(31, 66, 15),
  petal(-58, 60, 13) + petal(58, 60, 13),
  petal(-82, 53, 9) + petal(82, 53, 9),
];
const cut = (row: number) =>
  `<mask id="m${row}"><path fill="white" d="M-20-20h160v160H-20z"/><g stroke="black" stroke-width="4.5">${rows.slice(0, row).join("")}</g></mask>`;

export const lotusShape = svg(
  `${rows.map((row, i) => `${i ? cut(i) : ""}<g${i ? ` mask="url(#m${i})"` : ""}>${row}</g>`).join("")}<path d="M26 101C44 107 76 107 94 101L90 105C74 111 46 111 30 105ZM42 112C54 115 66 115 78 112L74 115C66 117.500 54 117.500 46 115Z"/>`,
);

export const lampShape = svg(
  // The flame with a brighter heart, the dish, the turned stem and the foot.
  `<path fill-rule="evenodd" d="M60 3C66 14 73 21 73 30A13 13 0 0 1 47 30C47 21 54 14 60 3ZM60 20C57 25 55 28 55 32A5 5 0 0 0 65 32C65 28 63 25 60 20Z"/><path d="M20 47H100C98 60 84 68 69 70H51C36 68 22 60 20 47Z"/><path d="M51 73H69L66 79H54Z"/><path d="M55 82H65C64 86 69 87 69 91C69 95 64 96 65 100H55C56 96 51 95 51 91C51 87 56 86 55 82Z"/><path d="M53 103H67C70 108 84 109 90 116H30C36 109 50 108 53 103Z"/>`,
);

/** An address for a drawing: its markup as a data address, and any other text as it is. */
export const addressOf = (shape: string): string => {
  if (!shape.trimStart().startsWith("<")) return shape;
  const known = /xmlns=/.test(shape)
    ? shape
    : shape.replace(/<(svg)\b/, '<$1 xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml,${encodeURIComponent(known)}`;
};

/**
 * The markup of a drawing on the page, with the colours and lines its classes give it written out,
 * so it looks the same where the page's styles don't reach.
 */
export const markupOf = (drawing: SVGSVGElement): string => {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  const { width, height } = drawing.viewBox?.baseVal ?? { width: 0, height: 0 };
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width || 120));
  copy.setAttribute("height", String(height || 120));
  const [from, to] = [drawing, copy].map((one) => [one, ...one.querySelectorAll("*")]);
  from?.forEach((node, i) => {
    const seen = getComputedStyle(node);
    const written = to?.[i];
    for (const name of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"]) {
      const value = seen.getPropertyValue(name);
      if (value) written?.setAttribute(name, value);
    }
    written?.removeAttribute("class");
    written?.removeAttribute("style");
  });
  return new XMLSerializer().serializeToString(copy);
};
