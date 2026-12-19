// Draws a background made of elements, CSS or SVG on a canvas, for the site's downloads. Only the
// `frame.ts` beside a component uses it, and neither is ever installed.
import type {
  BackgroundPainter,
  BackgroundScene,
  CreatePainter,
  Rgb,
} from "../lib/background/background";

/** The theme's timing where the background sits, and the moment it is at. */
export interface ElementsMoment<Own = undefined> {
  /** Seconds since its animations started. */
  time: number;
  /** Nothing has moved: the still frame. */
  still: boolean;
  /** Seconds of `--duration-fast`, `--duration-loop` and `--duration-ambient`. */
  fast: number;
  loop: number;
  ambient: number;
  /** `--ease-in-out`, from 0 to 1. */
  ease: (share: number) => number;
  /** The monospaced font it writes with. */
  mono: string;
  /** The box it was read from, in CSS pixels. */
  box: { width: number; height: number };
  /** What the component adds, such as where its lines run. */
  own: Own | undefined;
}

/** A painter that can also read the moment an element background on the page is at. */
export type FramePainter<S> = BackgroundPainter<S> & { read?(host: HTMLElement): unknown };

/** A CSS cubic-bezier timing function. */
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (share: number) => {
  if (share <= 0 || share >= 1) return Math.min(1, Math.max(0, share));
  const along = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let [low, high] = [0, 1];
  for (let step = 0; step < 20; step++) {
    const middle = (low + high) / 2;
    if (along(x1, x2, middle) < share) low = middle;
    else high = middle;
  }
  return along(y1, y2, (low + high) / 2);
};

/** A colour as a canvas takes it. */
export const ink = (color: Readonly<Rgb>, alpha = 1): string =>
  `#${[...color, alpha * 255]
    .map((part) =>
      Math.round(Math.min(255, Math.max(0, part)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Where a cycle is, 0 to 1. `delay` may be negative; before a positive one is over it rests at 0. */
export const phase = (time: number, every: number, delay = 0): number =>
  time < delay ? 0 : ((((time - delay) / every) % 1) + 1) % 1;

const seconds = (value: string, fallback: number) => {
  const [, number, unit] = /^\s*([\d.]+)(m?s)\s*$/.exec(value) ?? [];
  return number ? Number(number) / (unit === "ms" ? 1000 : 1) : fallback;
};

/** Reads the moment the element background in `host` is at. */
const readMoment = <Own>(
  host: HTMLElement,
  read: ((host: HTMLElement) => Own) | undefined,
): ElementsMoment<Own> => {
  const style = getComputedStyle(host);
  const value = (name: string) => style.getPropertyValue(name);
  const curve = /cubic-bezier\(([^)]+)\)/.exec(value("--ease-in-out"))?.[1]?.split(",").map(Number);
  // Every animation in the background starts together, so any one of them tells the time.
  const times = [...host.querySelectorAll(":scope > [aria-hidden]")]
    .flatMap((layer) => layer.getAnimations({ subtree: true }))
    .map(({ currentTime }) => (typeof currentTime === "number" ? currentTime : 0));
  return {
    time: Math.max(0, ...times) / 1000,
    still: times.length === 0,
    fast: seconds(value("--duration-fast"), 0.12),
    loop: seconds(value("--duration-loop"), 1.6),
    ambient: seconds(value("--duration-ambient"), 12),
    ease: bezier(...((curve ?? [0.4, 0, 0.2, 1]) as [number, number, number, number])),
    mono: value("--font-mono") || "monospace",
    box: { width: host.clientWidth, height: host.clientHeight },
    own: read?.(host),
  };
};

/**
 * A painter for a background drawn with elements: `paint` draws any moment in a scene measured in
 * CSS pixels, the way the component's own styles do.
 */
export const elementsFrame =
  <S, Own = undefined>({
    colors,
    paint,
    period,
    read,
  }: {
    colors(settings: S): string[];
    paint(
      pen: CanvasRenderingContext2D,
      moment: ElementsMoment<Own>,
      scene: BackgroundScene<S>,
    ): void;
    /** Seconds until it repeats itself exactly, for one that does. */
    period?(settings: S, moment: ElementsMoment<Own>): number | undefined;
    read?(host: HTMLElement): Own;
  }): CreatePainter<S> =>
  (canvas) => {
    const pen = canvas.getContext("2d");
    if (!pen) return undefined;
    let moment: ElementsMoment<Own> = {
      time: 0,
      still: true,
      fast: 0.12,
      loop: 1.6,
      ambient: 12,
      ease: bezier(0.4, 0, 0.2, 1),
      mono: "monospace",
      box: { width: 0, height: 0 },
      own: undefined,
    };
    const painter: FramePainter<S> = {
      colors,
      advance(by) {
        moment = { ...moment, still: false, time: moment.time + by };
      },
      draw(scene) {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.clearRect(0, 0, canvas.width, canvas.height);
        pen.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0);
        paint(pen, moment, scene);
      },
      period: (settings) => period?.(settings, moment),
      read: (host) => readMoment(host, read),
      save: () => moment,
      restore(saved) {
        moment = { ...moment, ...(saved as Partial<ElementsMoment<Own>>) };
      },
    };
    return painter;
  };

/** A painter for an item with several drawings: it becomes the one its settings name. */
export const painterByChoice =
  <S>(
    pick: (settings: S) => CreatePainter<S>,
    colors: (settings: S) => string[],
  ): CreatePainter<S> =>
  (canvas) => {
    if (!document.createElement("canvas").getContext("webgl2")) return undefined;
    let painter: BackgroundPainter<S> | undefined;
    return {
      colors,
      ownQuiet: true,
      prepare(scene) {
        painter ??= pick(scene.settings)(canvas);
        if (!painter) throw new Error("This browser can't draw it.");
        painter.prepare?.(scene);
      },
      advance: (seconds, scene) => painter?.advance(seconds, scene),
      draw: (scene) => painter?.draw(scene),
      save: () => painter?.save(),
      restore: (moment, scene) => painter?.restore(moment, scene),
      release: () => painter?.release?.(),
    };
  };
