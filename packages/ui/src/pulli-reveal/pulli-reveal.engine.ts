// What every effect of the reveal shares: the clock, the colours, the picture fitted to the box,
// and how much of the image shows at each place. Each effect only says how a place looks. The
// canvas holds what hides the image: where it is clear, the real image in the page shows through.
import {
  type BackgroundPalette,
  clamp,
  pixelRatio,
  type Rgb,
  readPalette,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { frameClock, watchTheme } from "../../system/pointer-canvas";
import { tokenMs } from "../../system/spring-curve";
import type { PulliRevealLook } from "./styles";

export type RevealStage = "queued" | "rendering" | "ready";

export interface RevealScene {
  look: PulliRevealLook;
  /** The box in CSS pixels, and the canvas pixels each one gets. */
  width: number;
  height: number;
  ratio: number;
  rtl: boolean;
  /** The ink, the paper, then the three printing colours. */
  palette: BackgroundPalette;
  /** The image that is covered, and the one the reveal ends on. They may be the same. */
  first: HTMLImageElement;
  last: HTMLImageElement;
  /** Where the pointer is, or was last. */
  pointer: { x: number; y: number; inside: boolean };
  /** How far the reveal of the whole image has come, 0 to 1, and where it spreads from. */
  whole: number;
  origin: { x: number; y: number };
}

export interface RevealDrawing {
  /** Lays the drawing out for a size, a theme and settings. */
  prepare(scene: RevealScene): void;
  /** Moves on by so many seconds and draws. True while something still moves. */
  draw(scene: RevealScene, seconds: number): boolean;
  /** How long the whole image takes to show, in lengths of a page change. */
  sweep?: number;
  /** What the status line says at a moment of the whole reveal. */
  stage?(whole: number): RevealStage;
  /** It only ever shows as a whole, never in a circle. */
  whole?: boolean;
}

export type CreateReveal = (pen: CanvasRenderingContext2D) => RevealDrawing;

/** A canvas to work on, `width` by `height` of its own pixels. */
export const sheetOf = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return {
    canvas,
    pen: canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D,
  };
};

/** Draws an image over the whole of a canvas as `object-fit: cover` does in the page. */
export const drawCover = (
  pen: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) => {
  const [wide, high] = [image.naturalWidth || 1, image.naturalHeight || 1];
  const scale = Math.max(width / wide, height / high);
  const [w, h] = [width / scale, height / scale];
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, (wide - w) / 2, (high - h) / 2, w, h, 0, 0, width, height);
};

/** The image fitted to a sheet of its own. */
export const fitted = (image: HTMLImageElement, width: number, height: number) => {
  const sheet = sheetOf(width, height);
  drawCover(sheet.pen, image, sheet.canvas.width, sheet.canvas.height);
  return sheet;
};

/**
 * How light each pixel of the image is, 0 to 1, with its darkest part at 0 and its lightest at 1,
 * so a pale or a dim photo still prints with all of its tones.
 */
export const tones = (image: HTMLImageElement, width: number, height: number) => {
  const { canvas, pen } = fitted(image, width, height);
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
  const light = new Float32Array(canvas.width * canvas.height);
  const count = new Uint32Array(256);
  for (let i = 0; i < light.length; i++) {
    const at = i * 4;
    const tone =
      0.299 * (data[at] ?? 0) + 0.587 * (data[at + 1] ?? 0) + 0.114 * (data[at + 2] ?? 0);
    light[i] = tone / 255;
    count[Math.round(tone)] = (count[Math.round(tone)] ?? 0) + 1;
  }
  // The darkest and lightest hundredth of the picture may fall outside.
  const spare = light.length / 100;
  const edge = (from: number, way: number) => {
    let [at, seen] = [from, 0];
    while (at > 0 && at < 255 && seen + (count[at] ?? 0) < spare) {
      seen += count[at] ?? 0;
      at += way;
    }
    return at / 255;
  };
  const [low, high] = [edge(1, 1), edge(254, -1)];
  const room = Math.max(0.1, high - low);
  for (let i = 0; i < light.length; i++) light[i] = clamp(((light[i] ?? 0) - low) / room, 0, 1);
  // Edges are drawn a little harder than they are and the middle tones lighter, as a printer does:
  // dots are coarse, and a face would get lost in them.
  const [cols, rows] = [canvas.width, canvas.height];
  const crisp = light.map((tone, i) => {
    const [col, row] = [i % cols, Math.floor(i / cols)];
    let sum = 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        sum += light[clamp(row + dy, 0, rows - 1) * cols + clamp(col + dx, 0, cols - 1)] ?? 0;
    return clamp(tone + (tone - sum / 25) * 1.1, 0, 1) ** 0.72;
  });
  return { light: crisp, data, width: cols, height: rows };
};

/** Softens an image by about `radius` px. It is worked out small, since nothing sharp is left. */
export const blurred = (image: HTMLImageElement, width: number, height: number, radius: number) => {
  const scale = Math.min(1, 4 / radius);
  const { canvas, pen } = fitted(image, Math.max(4, width * scale), Math.max(4, height * scale));
  const { width: w, height: h } = canvas;
  const picture = pen.getImageData(0, 0, w, h);
  let from: ArrayLike<number> = picture.data;
  // Three passes of a plain average each way come close to a true soft blur.
  for (let pass = 0; pass < 3; pass++) {
    for (const [step, lines, long, across] of [
      [4, h, w, w * 4],
      [w * 4, w, h, 4],
    ] as const) {
      const to = new Float32Array(from.length);
      for (let line = 0; line < lines; line++)
        for (let at = 0; at < long; at++)
          for (let part = 0; part < 4; part++) {
            let sum = 0;
            for (let near = -2; near <= 2; near++)
              sum += from[line * across + clamp(at + near, 0, long - 1) * step + part] ?? 0;
            to[line * across + at * step + part] = sum / 5;
          }
      from = to;
    }
  }
  picture.data.set(from);
  pen.putImageData(picture, 0, 0);
  return canvas;
};

/** How bright a colour looks, 0 to 1. */
export const lightness = ([r, g, b]: Readonly<Rgb>): number =>
  (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** The ink prints the dark parts, or the light ones where the ink is lighter than its paper. */
export const printsLight = ({ look, palette: { colors } }: RevealScene): boolean => {
  const [ink = [0, 0, 0], paper = [255, 255, 255]] = colors;
  return lightness(ink as Rgb) > lightness(paper as Rgb) !== look.invert;
};

/** Seconds the image takes to come in under the pointer. */
const riseSeconds = 0.07;
/** How much of the whole reveal each place takes for itself. */
const front = 0.4;

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * How much of the image shows at each of many places, 0 to 1. It rises in a soft circle round the
 * pointer and falls back over `linger`; the whole reveal spreads over it from its origin.
 */
export const makeField = (x: Float32Array, y: Float32Array) => {
  const count = x.length;
  const shown = new Float32Array(count);
  const warm = new Float32Array(count);
  const order = new Float32Array(count);
  let from = "";
  return {
    x,
    y,
    shown,
    /** Moves on, and says where anything shows or has just stopped showing. */
    advance(scene: RevealScene, seconds: number): { box?: Box; moving: boolean } {
      const { look, pointer, whole, origin, width, height } = scene;
      const place = `${Math.round(origin.x)} ${Math.round(origin.y)}`;
      if (place !== from) {
        from = place;
        const far = Math.hypot(
          Math.max(origin.x, width - origin.x),
          Math.max(origin.y, height - origin.y),
        );
        for (let i = 0; i < count; i++) {
          const away = Math.hypot((x[i] ?? 0) - origin.x, (y[i] ?? 0) - origin.y) / far;
          order[i] = clamp(away * 0.92 + scatter(i, 3) * 0.08, 0, 1);
        }
      }
      const inner = look.radius * (1 - look.softness);
      const rise = 1 - Math.exp(-seconds / riseSeconds);
      const fall = look.linger > 0 ? seconds / look.linger : 1;
      const box: Box = { left: width, top: height, right: 0, bottom: 0 };
      let moving = false;
      for (let i = 0; i < count; i++) {
        const [px, py] = [x[i] ?? 0, y[i] ?? 0];
        let now = warm[i] ?? 0;
        let aim = 0;
        if (pointer.inside) {
          const away = Math.hypot(px - pointer.x, py - pointer.y);
          if (away < look.radius)
            aim = away <= inner ? 1 : 1 - smooth((away - inner) / (look.radius - inner));
        }
        now = aim > now ? now + (aim - now) * rise : Math.max(aim, now - fall);
        if (aim - now > 0 && aim - now < 0.004) now = aim;
        warm[i] = now;
        const share = whole * (1 + front) - (order[i] ?? 0);
        const next = Math.max(now, whole >= 1 ? 1 : clamp(share / front, 0, 1));
        const before = shown[i] ?? 0;
        if (next === 0 && before === 0) continue;
        if (Math.abs(next - before) > 1e-4) moving = true;
        shown[i] = next;
        box.left = Math.min(box.left, px);
        box.right = Math.max(box.right, px);
        box.top = Math.min(box.top, py);
        box.bottom = Math.max(box.bottom, py);
      }
      return box.right < box.left ? { moving } : { box, moving };
    },
    /** Every place again from nothing, for a drawing laid out anew. */
    size: count,
  };
};

export type Field = ReturnType<typeof makeField>;

export interface Reveal {
  /** The pointer is at a place in the box, or gone. */
  point(at?: { x: number; y: number }): void;
  /** Shows the whole image, spreading from a place, or lets it go back. */
  whole(on: boolean, from?: { x: number; y: number }): void;
  /** Shows so much of it, 0 to 1, as the page scrolls. */
  scroll(share: number): void;
  update(look: PulliRevealLook): void;
  /** Draws while it is seen, and holds where it is while it isn't. */
  run(on: boolean): void;
  stop(): void;
}

/**
 * Starts a reveal on a canvas over the images. It draws only while something moves. Throws where
 * the browser keeps the image's pixels to itself, as with one from another site.
 */
export const startReveal = (
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  create: CreateReveal,
  images: { first: HTMLImageElement; last: HTMLImageElement },
  first: PulliRevealLook,
  onStage: (stage: RevealStage) => void,
): Reveal | undefined => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  const drawing = create(pen);
  const scene: RevealScene = {
    ...images,
    look: first,
    width: 1,
    height: 1,
    ratio: 1,
    rtl: false,
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [0, 0, 0],
      dark: false,
      colors: [],
    },
    pointer: { x: 0, y: 0, inside: false },
    whole: 0,
    origin: { x: 0, y: 0 },
  };
  let open = false;
  let scrolled: number | undefined;
  let running = false;
  let waited = 0;
  let sweepSeconds = 0.64;
  let stage: RevealStage | undefined;

  const frame = (seconds: number): boolean => {
    const { look } = scene;
    const before = scene.whole;
    if (scrolled !== undefined) {
      scene.whole += (scrolled - scene.whole) * (1 - Math.exp(-seconds / 0.09));
      if (Math.abs(scrolled - scene.whole) < 0.002) scene.whole = scrolled;
    } else if (open) {
      waited = 0;
      scene.whole = Math.min(1, scene.whole + seconds / sweepSeconds);
    } else if (scene.whole > 0) {
      // Stages rest on the finished picture for the length of `linger`; the rest goes back over it.
      waited += seconds;
      if (!drawing.stage) scene.whole -= look.linger > 0 ? seconds / look.linger : 1;
      else if (waited > look.linger) scene.whole -= (seconds / sweepSeconds) * 2.5;
      scene.whole = Math.max(0, scene.whole);
    }
    const moving = drawing.draw(scene, seconds);
    const now = drawing.stage?.(scene.whole);
    if (now && now !== stage) {
      stage = now;
      onStage(now);
    }
    const waiting = scrolled === undefined && !open && scene.whole > 0;
    return running && (moving || waiting || before !== scene.whole);
  };
  const clock = frameClock(frame);
  const wake = () => {
    if (running) clock.wake();
  };

  /** Reads the size and the colours again, lays the drawing out and draws it where it is. */
  const look = () => {
    const box = host.getBoundingClientRect();
    const paint = scene.look;
    scene.width = Math.max(1, host.offsetWidth || box.width);
    scene.height = Math.max(1, host.offsetHeight || box.height);
    scene.ratio = pixelRatio();
    scene.rtl = getComputedStyle(host).direction === "rtl";
    scene.palette = readPalette(host, canvas.parentElement ?? host, [
      tokenColor(paint.ink),
      paint.paper === "background" ? "var(--background)" : tokenColor(paint.paper),
      tokenColor("chart-2"),
      tokenColor("accent"),
      tokenColor("chart-4"),
    ]);
    sweepSeconds = (tokenMs(host, "--duration-page", 640) / 1000) * (drawing.sweep ?? 1);
    canvas.width = Math.round(scene.width * scene.ratio);
    canvas.height = Math.round(scene.height * scene.ratio);
    drawing.prepare(scene);
    frame(0);
  };
  look();
  // A size or a theme that changes many times in a row is drawn once a frame.
  let asked = 0;
  const lookSoon = () => {
    if (!asked)
      asked = requestAnimationFrame(() => {
        asked = 0;
        look();
        wake();
      });
  };
  let size = `${scene.width} ${scene.height}`;
  const sizes =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => {
          const now = `${host.offsetWidth} ${host.offsetHeight}`;
          if (now !== size) lookSoon();
          size = now;
        })
      : undefined;
  sizes?.observe(host);
  const unwatch = watchTheme(lookSoon);

  return {
    point(at) {
      if (drawing.whole) return;
      Object.assign(scene.pointer, at, { inside: at !== undefined });
      wake();
    },
    whole(on, from) {
      if (on && scene.whole === 0 && from) scene.origin = from;
      open = on;
      wake();
    },
    scroll(share) {
      scene.origin = { x: scene.width / 2, y: scene.height };
      scrolled = share;
      wake();
    },
    update(next) {
      scene.look = next;
      look();
      wake();
    },
    run(on) {
      running = on;
      if (on) clock.wake();
      else clock.stop();
    },
    stop() {
      clock.stop();
      cancelAnimationFrame(asked);
      sizes?.disconnect();
      unwatch();
    },
  };
};
