"use client";

// What Kolam's backgrounds share. A background that draws on a canvas is a painter: it gets its
// colours, moves on by so many seconds and draws. This module does the rest: it loads the painter
// when the background first shows, runs the clock, stops it off screen and in a hidden tab, follows
// the size, the theme, the pointer and the quiet zone, and reports when WebGL2 is missing or lost
// so the background can show its CSS fallback.
import { type RefObject, useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import {
  type QuietRect,
  type QuietZoneMode,
  type QuietZoneShape,
  quietClearShare,
  quietGround,
  quietKeep,
  quietRects,
  quietShare,
  quietStrength,
  quietTextRatio,
  readQuietColors,
  watchQuietZone,
} from "../../system/quiet-zone";

/** Red, green and blue from 0 to 255. */
export type Rgb = [number, number, number];

/** The four quiet zone props every background takes. */
export interface QuietProps {
  quietZone: QuietZoneMode;
  quietPadding: number;
  quietFeather: number;
  quietShape: QuietZoneShape;
}

/** The theme's colours where a background sits. */
export interface BackgroundPalette {
  /** The colour behind the background. */
  ground: Rgb;
  text: Rgb;
  muted: Rgb;
  /** Whether the ground is dark, so light on it can brighten. */
  dark: boolean;
  /** The colours the painter asked for, in its order. */
  colors: Rgb[];
}

/** A place in the box, in CSS pixels from its top left corner. */
export interface BackgroundPoint {
  x: number;
  y: number;
}

/** What a painter draws into, and what is going on around it. */
export interface BackgroundScene<S> {
  settings: S;
  palette: BackgroundPalette;
  /** The box in CSS pixels, and the canvas pixels each one gets. */
  width: number;
  height: number;
  ratio: number;
  /** The box reads from right to left. */
  rtl: boolean;
  /** One frame at rest: no entrance, no pointer. */
  still: boolean;
  /** A touch screen, which gets fewer particles. */
  coarse: boolean;
  /** Where the pointer is, in CSS pixels from the top left corner, and how fast it moves. */
  pointer: { x: number; y: number; vx: number; vy: number; inside: boolean };
  /** The quiet zone, for a painter that softens its own drawing. */
  quiet: { props: QuietProps; rects: QuietRect[] };
}

/**
 * One background's drawing. Everything it shows comes from the scene and the seconds it has moved
 * on, never from the wall clock, so any moment can be drawn at any size.
 */
export interface BackgroundPainter<S> {
  /** Every CSS colour it draws with. */
  colors(settings: S): string[];
  /** Runs before the first frame and when the settings, the colours or the size change. */
  prepare?(scene: BackgroundScene<S>): void;
  /** It writes in the page's font, so it measures again when a font arrives. */
  writes?: boolean;
  /** Anything to finish before the first moving frame, such as timing the graphics card. */
  ready?(settings: S): Promise<void>;
  /** Moves on by `seconds`, however many. */
  advance(seconds: number, scene: BackgroundScene<S>): void;
  /** Draws the moment it is at on a cleared canvas. */
  draw(scene: BackgroundScene<S>): void;
  /** Other colours it mixes from the palette's, for the quiet zone to count. */
  tints?(palette: BackgroundPalette, settings: S): Rgb[];
  /** Softens the quiet zone in its own drawing; left out, a mask does it. */
  ownQuiet?: boolean;
  /**
   * The share of the canvas's pixels it draws, 0 to 1: a soft shader looks the same at half. It may
   * change while it runs, such as when the graphics card can't keep up.
   */
  detail?: number | ((settings: S) => number);
  /** A press at a place in the box. Returns true to hold on until it is let go. */
  press?(x: number, y: number, scene: BackgroundScene<S>): boolean;
  letGo?(scene: BackgroundScene<S>): void;
  /** Does something a button or a key asks for, such as "shake". */
  act?(name: string, scene: BackgroundScene<S>, at?: BackgroundPoint): void;
  /** The moment it is at, for another painter to start from. */
  save(): unknown;
  restore(moment: unknown, scene: BackgroundScene<S>): void;
  /** Seconds until it repeats itself exactly, for one that does. */
  period?(settings: S): number | undefined;
  release?(): void;
}

/** Starts a painter on a canvas, or nothing where the browser can't draw it. */
export type CreatePainter<S> = (canvas: HTMLCanvasElement) => BackgroundPainter<S> | undefined;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Eases 0 to 1, starting and ending softly. */
export const smooth = (share: number): number => {
  const at = clamp(share, 0, 1);
  return at * at * (3 - 2 * at);
};

/** A colour at an opacity, as the hex value a canvas takes. */
export const inkOf = (color: Readonly<Rgb>, alpha = 1): string =>
  `#${[...color, clamp(alpha, 0, 1) * 255].map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

/** The quiet zone's corner radius for a padding, in CSS pixels. */
export const quietCorner = (padding: number): number => Math.max(12, padding * 3);

const linear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

/** A colour's relative luminance, 0 to 1. */
export const luminance = ([r, g, b]: Readonly<Rgb>): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

export const mixRgb = (a: Readonly<Rgb>, b: Readonly<Rgb>, share: number): Rgb => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];

/** A seeded random number source, so a scatter is the same every time it is drawn. */
export const seeded = (seed: number): (() => number) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

/** A share from 0 to 1 for a number, the same every time: `salt` gives each use its own. */
export const scatter = (index: number, salt = 0): number => {
  const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

/** The canvas pixels each CSS pixel gets: at most two, and less on touch screens. */
export const pixelRatio = (): number =>
  Math.min(window.devicePixelRatio || 1, isCoarse() ? 1.5 : 2);

export const isCoarse = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

/** Reads the theme's colours where `host` sits. `layer` is the background's own, unseen layer. */
export const readPalette = (
  host: HTMLElement,
  layer: Element,
  colors: readonly string[],
): BackgroundPalette => {
  const read = readQuietColors(layer, [
    quietGround(host),
    "var(--foreground)",
    "var(--muted-foreground)",
    ...colors,
  ])?.map(([r, g, b]): Rgb => [r, g, b]);
  const [ground = [255, 255, 255], text = [0, 0, 0], muted = text, ...rest] = read ?? [];
  return {
    ground: ground as Rgb,
    text: text as Rgb,
    muted: muted as Rgb,
    dark: luminance(ground as Rgb) < 0.2,
    colors: read ? rest : colors.map((): Rgb => [128, 128, 128]),
  };
};

// The quiet zone as a mask, for everything that isn't a shader.

/** The steps of a smooth fade, from 1 down to 0. */
const fadeSteps = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map(
  (at) => [at, 1 - at * at * (3 - 2 * at)] as const,
);

/** A mask's colour at an opacity, 0 to 1. */
const maskShade = (alpha: number) =>
  alpha >= 1 ? "black" : `color-mix(in srgb, black ${(alpha * 100).toFixed(2)}%, transparent)`;

/** A quiet rectangle as whole pixels with round corners, grown to the shape asked for. */
const quietOutline = (rect: QuietRect, shape: QuietZoneShape, padding: number) => {
  const [wide, high] = [(rect.right - rect.left) / 2, (rect.bottom - rect.top) / 2];
  const ellipse = shape === "ellipse";
  // The ellipse is a rounded one that passes outside the rectangle's corners.
  const [growX, growY] = ellipse ? [wide * 0.19, high * 0.19] : [0, 0];
  const corner = ellipse ? growX + growY + Math.sqrt(2 * growX * growY) : quietCorner(padding);
  return {
    left: Math.floor(rect.left - growX),
    top: Math.floor(rect.top - growY),
    right: Math.ceil(rect.right + growX),
    bottom: Math.ceil(rect.bottom + growY),
    corner: Math.floor(Math.min(corner, wide + growX, high + growY)),
  };
};

/**
 * The CSS mask that keeps `keep` of a layer's strength inside the quiet rectangles and eases back
 * to all of it across the feather. Every part of it is a gradient, so it needs no image to load.
 */
export const quietMask = (
  rects: readonly QuietRect[],
  { quietFeather, quietPadding, quietShape }: Omit<QuietProps, "quietZone">,
  keep: number,
): Record<
  "mask-image" | "mask-position" | "mask-size" | "mask-repeat" | "mask-composite",
  string
> => {
  const feather = Math.round(clamp(quietFeather, 1, 240));
  const layers: [
    image: string,
    x: number | string,
    y: number | string,
    size: string,
    op: string,
  ][] = [];
  const solid = (alpha: number) => {
    const shade = maskShade(alpha);
    return `linear-gradient(${shade}, ${shade})`;
  };
  // What is kept everywhere, over the whole layer less the zone.
  layers.push([solid(keep), 0, 0, "100% 100%", "add"]);
  layers.push([solid(1), 0, 0, "100% 100%", "subtract"]);
  for (const rect of rects) {
    const { left, top, right, bottom, corner } = quietOutline(rect, quietShape, quietPadding);
    const reach = corner + feather;
    const stops = [
      "black 0",
      ...fadeSteps.map(
        ([at, share]) => `${maskShade(share)} ${(corner + at * feather).toFixed(1)}px`,
      ),
    ].join(", ");
    const [x1, x2, y1, y2] = [left + corner, right - corner, top + corner, bottom - corner];
    const [width, height] = [Math.max(0, x2 - x1), Math.max(0, y2 - y1)];
    const tile = (image: string, x: number, y: number, w: number, h: number) => {
      if (w > 0 && h > 0) layers.push([image, `${x}px`, `${y}px`, `${w}px ${h}px`, "add"]);
    };
    tile(solid(1), x1, y1, width, height);
    tile(`linear-gradient(to top, ${stops})`, x1, y1 - reach, width, reach);
    tile(`linear-gradient(to bottom, ${stops})`, x1, y2, width, reach);
    tile(`linear-gradient(to left, ${stops})`, x1 - reach, y1, reach, height);
    tile(`linear-gradient(to right, ${stops})`, x2, y1, reach, height);
    for (const [at, x, y] of [
      ["100% 100%", x1 - reach, y1 - reach],
      ["0 100%", x2, y1 - reach],
      ["100% 0", x1 - reach, y2],
      ["0 0", x2, y2],
    ] as const) {
      tile(`radial-gradient(circle ${reach}px at ${at}, ${stops})`, x, y, reach, reach);
    }
  }
  const list = (pick: (layer: (typeof layers)[number]) => string) => layers.map(pick).join(", ");
  return {
    "mask-image": list(([image]) => image),
    "mask-position": list(([, x, y]) => `${x} ${y}`),
    "mask-size": list(([, , , size]) => size),
    "mask-repeat": list(() => "no-repeat"),
    "mask-composite": list(([, , , , op]) => op),
  };
};

/** The opacity a layer drawn in `colors` keeps in the quiet zone. */
const keepOf = (palette: BackgroundPalette, tints: readonly Rgb[], mode: QuietZoneMode) =>
  mode === "off"
    ? 1
    : quietStrength(palette.ground, [...palette.colors, ...tints], [palette.text, palette.muted]) *
      (mode === "clear" ? quietClearShare : 1);

const quietProps = (props: QuietProps): QuietProps => ({
  ...props,
  quietPadding: clamp(props.quietPadding, 0, 96),
  quietFeather: clamp(props.quietFeather, 0, 240),
});

/** Puts the quiet zone's mask on a layer, or takes it off when nothing needs it. */
const setMask = (
  layer: HTMLElement,
  rects: readonly QuietRect[],
  props: QuietProps,
  keep: number,
) => {
  const mask = quietMask(rects, props, keep);
  for (const [name, value] of Object.entries(mask)) {
    if (props.quietZone !== "off" && rects.length > 0 && keep < 1) {
      if (layer.style.getPropertyValue(name) !== value) layer.style.setProperty(name, value);
    } else layer.style.removeProperty(name);
  }
};

/** Runs `onChange` as `watchQuietZone` does, and once more when the page's colour change settles. */
const follow = (host: HTMLElement, layer: Element, onChange: () => void) => {
  let settle = 0;
  const stop = watchQuietZone(host, layer, () => {
    onChange();
    window.clearTimeout(settle);
    settle = window.setTimeout(onChange, 400);
  });
  return () => {
    window.clearTimeout(settle);
    stop();
  };
};

/**
 * The quiet zone for a background drawn with elements, CSS or SVG: softens `layer` behind the
 * content of `host` marked `data-quiet`. `colors` are the CSS colours the layer draws with, and
 * `most` is the most opacity it ever has, for one that is never solid. `on` false leaves it off.
 */
export const useQuietMask = (
  host: RefObject<HTMLElement | null>,
  layer: RefObject<HTMLElement | null>,
  colors: readonly string[],
  props: QuietProps,
  { on = true, most = 1 }: { on?: boolean; most?: number } = {},
): void => {
  const key = JSON.stringify([colors, props, on, most]);
  useEffect(() => {
    const [box, drawing] = [host.current, layer.current];
    const [drawn, zone, active, full] = JSON.parse(key) as [string[], QuietProps, boolean, number];
    if (!box || !drawing || !active) return;
    const own = quietProps(zone);
    return follow(box, drawing, () => {
      const rects = own.quietZone === "off" ? [] : quietRects(box, own.quietPadding);
      if (rects.length === 0) return setMask(drawing, rects, own, 1);
      const keep = keepOf(readPalette(box, drawing, drawn), [], own.quietZone) / full;
      setMask(drawing, rects, own, Math.min(own.quietZone === "clear" ? quietClearShare : 1, keep));
    });
  }, [host, layer, key]);
};

/** The opacity a layer drawn in `colors` may have behind all of the text in `host`. */
export const quietOpacity = (
  host: HTMLElement,
  layer: Element,
  colors: readonly string[],
  mode: QuietZoneMode = "soft",
): number => quietKeep(host, layer, colors, mode);

/** The middle of each child element of `layer`, in px from its top left, and how far it reaches. */
export const childPlaces = (layer: Element) =>
  ([...layer.children] as HTMLElement[]).map((one) => ({
    one,
    x: one.offsetLeft + one.offsetWidth / 2,
    y: one.offsetTop + one.offsetHeight / 2,
    reach: Math.max(one.offsetWidth, one.offsetHeight) * 0.8,
  }));

/**
 * The quiet zone for a background made of many small elements, each softened by itself: every
 * child of `layer` gets the share of its strength it keeps as `variable`, now and whenever the
 * zone changes. Returns its clean-up.
 */
export const watchQuietPlaces = (
  host: HTMLElement,
  layer: Element,
  colors: readonly string[],
  props: QuietProps,
  variable: string,
) => {
  const { quietZone, quietPadding: padding, quietFeather: feather, quietShape } = quietProps(props);
  return watchQuietZone(host, layer, () => {
    const rects = quietZone === "off" ? [] : quietRects(host, padding);
    const keep = rects.length > 0 ? quietOpacity(host, layer, colors, quietZone) : 1;
    // Every element is measured before any is changed, so the page is laid out once.
    for (const { one, x, y, reach } of childPlaces(layer)) {
      const kept =
        1 - quietShare(x, y, rects, { shape: quietShape, padding, feather, reach }) * (1 - keep);
      if (kept < 1) one.style.setProperty(variable, kept.toFixed(3));
      else one.style.removeProperty(variable);
    }
  });
};

// The clock and the canvas.

/** Whether a background's box is on screen in a visible tab, and whether it must hold still. */
export const useBackgroundState = (
  host: RefObject<HTMLElement | null>,
): { onScreen: boolean; still: boolean } => ({
  onScreen: useOnScreen(host),
  still: useStill(host),
});

/** The moment each mounted background is at, by its box. */
const moments = new WeakMap<Element, () => unknown>();

/** The moment the painter inside `host` is at, for another painter to draw or start from. */
export const backgroundMoment = (host: Element): unknown => moments.get(host)?.();

interface Running<S> {
  update(settings: S, quiet: QuietProps): void;
  /** `running` draws every frame; `still` draws one frame at rest. */
  mode(running: boolean, still: boolean): void;
  act(name: string, at?: BackgroundPoint): void;
  stop(): void;
}

function runPainter<S>(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  painter: BackgroundPainter<S>,
  first: { settings: S; quiet: QuietProps; still: boolean },
): Running<S> {
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, inside: false };
  const scene: BackgroundScene<S> = {
    settings: first.settings,
    palette: { ground: [0, 0, 0], text: [0, 0, 0], muted: [0, 0, 0], dark: false, colors: [] },
    width: 0,
    height: 0,
    ratio: 1,
    rtl: false,
    still: first.still,
    coarse: isCoarse(),
    pointer,
    quiet: { props: quietProps(first.quiet), rects: [] },
  };
  let running = false;
  let frame = 0;
  let last = 0;
  let movedAt = 0;
  let held = false;
  let seen = "";

  const paint = () => painter.draw(scene);
  const detailNow = () => {
    const { detail = 1 } = painter;
    return typeof detail === "function" ? detail(scene.settings) : detail;
  };
  let detail = 1;

  /** Reads the size, the colours and the quiet zone again, then draws. */
  const look = () => {
    const box = host.getBoundingClientRect();
    const { settings, quiet } = scene;
    detail = detailNow();
    const ratio = pixelRatio() * detail;
    const [width, height] = [Math.max(1, box.width), Math.max(1, box.height)];
    const rtl = getComputedStyle(host).direction === "rtl";
    const palette = readPalette(host, canvas.parentElement ?? canvas, painter.colors(settings));
    const now = JSON.stringify([width, height, ratio, rtl, scene.still, palette, settings]);
    Object.assign(scene, { width, height, ratio, rtl, palette });
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (now !== seen) {
      seen = now;
      painter.prepare?.(scene);
    }
    quiet.rects = quiet.props.quietZone === "off" ? [] : quietRects(host, quiet.props.quietPadding);
    if (!painter.ownQuiet) {
      const tints = painter.tints?.(palette, settings) ?? [];
      const keep = quiet.rects.length > 0 ? keepOf(palette, tints, quiet.props.quietZone) : 1;
      setMask(canvas, quiet.rects, quiet.props, keep);
    }
    paint();
  };

  const tick = (now: number) => {
    const seconds = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    // The pointer's speed eases off when it stops moving.
    if (now - movedAt > 60) {
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
    }
    painter.advance(seconds, scene);
    if (detailNow() === detail) paint();
    else look();
    frame = requestAnimationFrame(tick);
  };

  const place = (event: PointerEvent) => {
    const box = host.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    const now = performance.now();
    const gap = Math.max(8, now - movedAt);
    if (pointer.inside && gap < 120) {
      pointer.vx = pointer.vx / 2 + ((x - pointer.x) / gap) * 500;
      pointer.vy = pointer.vy / 2 + ((y - pointer.y) / gap) * 500;
    }
    Object.assign(pointer, { x, y, inside: true });
    movedAt = now;
  };
  const leave = () => {
    if (!held) pointer.inside = false;
  };
  const press = (event: PointerEvent) => {
    place(event);
    if (!running) return;
    // A press on one of the content's own controls is the control's.
    if ((event.target as Element).closest("a, button, input, select, textarea, label")) return;
    held = painter.press?.(pointer.x, pointer.y, scene) ?? false;
    if (held) host.setPointerCapture(event.pointerId);
  };
  const release = (event: PointerEvent) => {
    if (!held) return;
    held = false;
    painter.letGo?.(scene);
    const box = host.getBoundingClientRect();
    pointer.inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
  };
  const listeners = [
    ["pointermove", place],
    ["pointerdown", press],
    ["pointerup", release],
    ["pointercancel", release],
    ["pointerleave", leave],
  ] as const;
  for (const [type, listener] of listeners) host.addEventListener(type, listener);

  const fonts = painter.writes ? document.fonts : undefined;
  const measure = () => {
    seen = "";
    look();
  };
  fonts?.addEventListener?.("loadingdone", measure);

  moments.set(host, () => painter.save());
  const unfollow = follow(host, canvas.parentElement ?? canvas, look);

  return {
    update(settings, quiet) {
      scene.settings = settings;
      scene.quiet.props = quietProps(quiet);
      look();
    },
    mode(nextRunning, still) {
      const changed = scene.still !== still;
      running = nextRunning && !still;
      scene.still = still;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      if (changed) look();
      if (running) frame = requestAnimationFrame(tick);
    },
    act(name, at) {
      if (running) painter.act?.(name, scene, at);
    },
    stop() {
      cancelAnimationFrame(frame);
      fonts?.removeEventListener?.("loadingdone", measure);
      unfollow();
      for (const [type, listener] of listeners) host.removeEventListener(type, listener);
      moments.delete(host);
      painter.release?.();
    },
  };
}

/** Gets a canvas's shader ready to draw without holding up the page, by its canvas. */
const warmUps = new WeakMap<HTMLCanvasElement, () => Promise<void>>();

/** The canvases getting ready to draw at the moment. */
const starting = new Set<Promise<void>>();

const nextTask = (wait = 0) => new Promise<void>((next) => setTimeout(next, wait));

/**
 * Runs a background's painter on the canvas it returns a ref for. `load` fetches the painter's code
 * the first time the background shows. `failed` turns true when the browser can't draw it, or when
 * the drawing context is lost: show a still CSS version then.
 */
export function useBackground<S extends object>(
  host: RefObject<HTMLElement | null>,
  load: () => Promise<CreatePainter<S>>,
  {
    settings,
    quiet,
    running,
    still,
  }: { settings: S; quiet: QuietProps; running: boolean; still: boolean },
): {
  canvas: RefObject<HTMLCanvasElement | null>;
  failed: boolean;
  /** Asks the painter for something, such as "shake". Nothing happens while it rests. */
  act: (name: string, at?: BackgroundPoint) => void;
} {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const engine = useRef<Running<S> | null>(null);
  const latest = useRef({ settings, quiet, running, still, load });
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  // A lost canvas, kept until the browser gives its context back. That counts once.
  const lostCanvas = useRef<HTMLCanvasElement | null>(null);
  if (running && !shown) setShown(true);
  const key = JSON.stringify([settings, quiet]);

  useEffect(() => {
    latest.current = { settings, quiet, running, still, load };
  });

  useEffect(() => {
    const [box, surface] = [host.current, canvas.current];
    if (!shown || failed || !box || !surface) return;
    let stopped = false;
    const fail = () => {
      if (!stopped) setFailed(true);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      if (!lostCanvas.current) {
        lostCanvas.current = surface;
        surface.addEventListener("webglcontextrestored", () => setFailed(false), { once: true });
      }
      fail();
    };
    surface.addEventListener("webglcontextlost", lost);
    const start = async () => {
      const create = await latest.current.load();
      if (stopped) return;
      const made = create(surface);
      if (!made) return fail();
      // Getting a shader ready takes a while on a slow computer, and a page without a graphics card
      // stands still until a canvas it shows has finished drawing. So the canvas is out of the page
      // until it is ready, and the page can answer in between. A still frame is drawn only once, so
      // it is drawn straight away.
      if (latest.current.still) await nextTask();
      else {
        const warming = (async () => {
          await (warmUps.get(surface)?.() ?? nextTask());
          if (!stopped) await made.ready?.(latest.current.settings);
        })();
        starting.add(warming);
        surface.style.display = "none";
        try {
          await warming.finally(() => starting.delete(warming));
          // Canvases that start together show together, so one never waits on the next one's start.
          // Two seconds at most, in case another one never gets ready.
          await Promise.race([Promise.allSettled([...starting]), nextTask(2000)]);
        } finally {
          surface.style.removeProperty("display");
        }
      }
      if (stopped) return made.release?.();
      const now = latest.current;
      engine.current = runPainter(box, surface, made, now);
      engine.current.mode(now.running, now.still);
    };
    start().catch(fail);
    return () => {
      stopped = true;
      surface.removeEventListener("webglcontextlost", lost);
      engine.current?.stop();
      engine.current = null;
    };
  }, [host, shown, failed]);

  // One key for every setting, so the painter hears of a change once per render that has one.
  useEffect(() => {
    if (key) engine.current?.update(latest.current.settings, latest.current.quiet);
  }, [key]);

  useEffect(() => {
    engine.current?.mode(running, still);
  }, [running, still]);

  return { canvas, failed, act: (name, at) => engine.current?.act(name, at) };
}

// Painters whose moment is a few numbers, which is most of them.

/** What every such painter keeps: the seconds since it started, and anything of its own. */
export interface PainterMoment {
  time: number;
}

/**
 * A painter on a 2D canvas. `paint` draws on a cleared canvas measured in CSS pixels, at `time`:
 * the seconds since it started, or `rest` for the still frame. `start` is the moment it begins at,
 * plain values only, since a download carries on from a copy of it.
 */
export const canvasPainter = <S, M extends PainterMoment = PainterMoment>(
  canvas: HTMLCanvasElement,
  {
    start,
    rest = 0,
    paint,
    advance,
    prepare,
    press,
    ...more
  }: {
    start: () => M;
    rest?: number | ((settings: S) => number);
    paint(pen: CanvasRenderingContext2D, scene: BackgroundScene<S>, time: number, moment: M): void;
    advance?(seconds: number, scene: BackgroundScene<S>, moment: M): void;
    prepare?(scene: BackgroundScene<S>, moment: M): void;
    press?(x: number, y: number, scene: BackgroundScene<S>, moment: M): void;
  } & Pick<BackgroundPainter<S>, "colors" | "tints" | "period" | "release" | "writes">,
): BackgroundPainter<S> | undefined => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  let moment = start();
  return {
    ...more,
    prepare: (scene) => prepare?.(scene, moment),
    advance(seconds, scene) {
      moment.time += seconds;
      advance?.(seconds, scene, moment);
    },
    draw(scene) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalAlpha = 1;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.setTransform(scene.ratio, 0, 0, scene.ratio, 0, 0);
      const still = typeof rest === "function" ? rest(scene.settings) : rest;
      paint(pen, scene, scene.still ? still : moment.time, moment);
    },
    press(x, y, scene) {
      press?.(x, y, scene, moment);
      return false;
    },
    save: () => structuredClone(moment),
    restore(saved) {
      moment = { ...moment, ...structuredClone(saved as M) };
    },
  };
};

/**
 * A picture drawn once to be stamped many times: `paint` gets a pen measured in CSS pixels, at
 * `ratio` canvas pixels each.
 */
export const pictureOf = (
  width: number,
  height: number,
  ratio: number,
  paint: (pen: CanvasRenderingContext2D) => void,
): HTMLCanvasElement => {
  const sheet = document.createElement("canvas");
  sheet.width = Math.max(1, Math.round(width * ratio));
  sheet.height = Math.max(1, Math.round(height * ratio));
  const pen = sheet.getContext("2d");
  if (pen) {
    pen.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0);
    paint(pen);
  }
  return sheet;
};

/**
 * Whether an entrance has played to its end on this page before, in this session, and a way to
 * note that it has. Where the browser keeps nothing, it always plays.
 */
export const entrance = (name: string): { played(): boolean; finish(): void } => {
  const key = `kolam-played:${name}:${window.location.pathname}`;
  return {
    played() {
      try {
        return window.sessionStorage.getItem(key) !== null;
      } catch {
        return false;
      }
    },
    finish() {
      try {
        window.sessionStorage.setItem(key, "1");
      } catch {
        // Nothing is kept, so it plays again next time.
      }
    },
  };
};

// WebGL2.

type ShaderValue = number | readonly number[];

export interface ShaderSurface {
  /** Sets uniforms by name. */
  set(values: Readonly<Record<string, ShaderValue>>): void;
  /** Draws one triangle over the whole canvas. */
  draw(): void;
  release(): void;
}

/** One triangle twice the canvas's size, so it covers every pixel with no seam. */
const vertexShader = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

/** One shader ready to run: `set` gives it uniforms by name and makes it the one that draws. */
export interface ShaderProgram {
  set(values: Record<string, ShaderValue>): void;
  release(): void;
}

/**
 * Makes a program that runs a fragment shader on every pixel, or on what a vertex shader of its own
 * places. Nothing when it can't be made.
 */
export const shaderProgram = (
  gl: WebGL2RenderingContext,
  fragmentShader: string,
  placeShader: string = vertexShader,
): ShaderProgram | undefined => {
  const program = gl.createProgram();
  if (!program) return undefined;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, placeShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return undefined;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    // It goes with the program.
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  const setters = new Map<string, (value: ShaderValue) => void>();
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(program, i);
    if (!info) continue;
    const at = gl.getUniformLocation(program, info.name);
    const list = (value: ShaderValue) => (typeof value === "number" ? [value] : value);
    const set = {
      [gl.INT]: (v: ShaderValue) => gl.uniform1iv(at, list(v)),
      [gl.SAMPLER_2D]: (v: ShaderValue) => gl.uniform1iv(at, list(v)),
      [gl.FLOAT]: (v: ShaderValue) => gl.uniform1fv(at, list(v)),
      [gl.FLOAT_VEC2]: (v: ShaderValue) => gl.uniform2fv(at, list(v)),
      [gl.FLOAT_VEC3]: (v: ShaderValue) => gl.uniform3fv(at, list(v)),
      [gl.FLOAT_VEC4]: (v: ShaderValue) => gl.uniform4fv(at, list(v)),
    }[info.type];
    if (set) setters.set(info.name.replace("[0]", ""), set);
  }
  return {
    set(values) {
      gl.useProgram(program);
      for (const [name, value] of Object.entries(values)) setters.get(name)?.(value);
    },
    release: () => gl.deleteProgram(program),
  };
};

/** Waits until the graphics card has drawn what it was given, and says how many ms that took. */
export const cardDone = async (gl: WebGL2RenderingContext): Promise<number> => {
  const began = performance.now();
  const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  // Two seconds at most: a card that never answers still gets to draw.
  while (done && !gl.isContextLost() && performance.now() - began < 2000) {
    await nextTask(1);
    if (gl.getSyncParameter(done, gl.SYNC_STATUS) === gl.SIGNALED) break;
  }
  gl.deleteSync(done);
  return performance.now() - began;
};

/** The shares of the canvas's pixels a slow graphics card comes down to, one after another. */
const paceShares = [1, 0.75, 0.55, 0.4, 0.3, 0.22];
/** The most ms a frame may take before it comes down, leaving the page room in a 20 ms frame. */
const paceMs = 9;

/**
 * Finds how many pixels this graphics card can draw in time. `ready` times the drawing at the size
 * it will have, and `feel` hears how long each frame took, so it comes down when many are late.
 */
export const cardPace = <S>(canvas: HTMLCanvasElement) => {
  let step = 0;
  let late = 0;
  // A card with time to spare is never the reason a frame is late, so it keeps its full picture.
  let quick = false;
  return {
    /** The share of the canvas's pixels to draw. */
    share: () => paceShares[step] ?? 1,
    feel(seconds: number) {
      if (quick) return;
      late = seconds > 0.034 ? late + 1 : Math.max(0, late - 0.5);
      if (late > 12 && step < paceShares.length - 1) [step, late] = [step + 1, 0];
    },
    async ready(settings: S, draw: (scene: BackgroundScene<S>) => void) {
      const gl = canvas.getContext("webgl2");
      if (!gl) return;
      const { clientWidth, clientHeight } = canvas.parentElement ?? {};
      const [width, height] = [clientWidth || 1, clientHeight || 1];
      const time = () => {
        const ratio = pixelRatio() * (paceShares[step] ?? 1);
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        draw({
          settings,
          palette: {
            ground: [0, 0, 0],
            text: [255, 255, 255],
            muted: [160, 160, 160],
            dark: true,
            colors: Array.from({ length: 6 }, (): Rgb => [200, 120, 60]),
          },
          width,
          height,
          ratio,
          rtl: false,
          still: true,
          coarse: isCoarse(),
          pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
          // With words in the middle, as most have.
          quiet: {
            props: { quietZone: "soft", quietPadding: 16, quietFeather: 80, quietShape: "ellipse" },
            rects: [
              { left: width * 0.3, top: height * 0.3, right: width * 0.7, bottom: height * 0.7 },
            ],
          },
        });
        return cardDone(gl);
      };
      // From the smallest up, so a slow card never has to draw the big one.
      step = paceShares.length - 1;
      await time();
      while (step > 0) {
        step--;
        // The best of a few counts, as the page is still busy starting and holds some of them up.
        let best = await time();
        for (let i = 0; i < 4 && best > paceMs; i++) best = Math.min(best, await time());
        quick = step === 0 && best < paceMs / 2;
        if (best <= paceMs) continue;
        step++;
        break;
      }
    },
  };
};

/**
 * Draws one pixel and waits until the graphics card has done it: the card finishes preparing a
 * shader on its first drawing.
 */
const warmUp = async (gl: WebGL2RenderingContext, program: ShaderProgram) => {
  gl.viewport(0, 0, 1, 1);
  program.set({});
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  await cardDone(gl);
};

/**
 * Sets up a fragment shader over the whole canvas, or nothing when WebGL2 is missing or the shader
 * doesn't run there. Nothing is logged, since the background shows its fallback instead.
 */
export const shaderSurface = (
  canvas: HTMLCanvasElement,
  fragmentShader: string,
): ShaderSurface | undefined => {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  const program = gl && shaderProgram(gl, fragmentShader);
  if (!gl || !program) return undefined;
  warmUps.set(canvas, () => warmUp(gl, program));
  return {
    set: program.set,
    draw() {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    release() {
      program.release();
      // A canvas that stays in the page may get a new painter straight away, so only one that has
      // left the page gives its context back.
      queueMicrotask(() => {
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
  };
};

/** A duration token in seconds, whichever unit the page's CSS writes it in. */
export const tokenSeconds = (element: Element, name: string, otherwise: number): number => {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  const number = Number.parseFloat(value);
  if (!(number > 0)) return otherwise;
  return value.endsWith("ms") ? number / 1000 : number;
};

const decoded = new WeakMap<HTMLImageElement, { src: string; bitmap?: ImageBitmap }>();

/**
 * An image's pixels, ready to upload, or nothing while they are worked out. The browser does that
 * beside the page, so a large photo doesn't hold it up; one wider than 2048 px is made smaller.
 */
export const imagePixels = (image: HTMLImageElement): ImageBitmap | undefined => {
  const { currentSrc: src, naturalWidth: width } = image;
  if (!image.complete || width === 0) return undefined;
  const kept = decoded.get(image);
  if (kept?.src === src) return kept.bitmap;
  const made: { src: string; bitmap?: ImageBitmap } = { src };
  decoded.set(image, made);
  createImageBitmap(image, { resizeWidth: Math.min(width, 2048), resizeQuality: "medium" }).then(
    (bitmap) => {
      made.bitmap = bitmap;
    },
    // The plain image stays, as it does when its site keeps its pixels.
    () => {},
  );
  return undefined;
};

/**
 * Puts a picture in a texture unit for a shader to read, stretched over the whole of it. Nothing
 * when the browser won't give its pixels out, as with an image from another site.
 */
export const shaderPicture = (
  gl: WebGL2RenderingContext,
  unit: number,
  picture: TexImageSource,
): WebGLTexture | undefined => {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  } catch {
    gl.deleteTexture(texture);
    return undefined;
  }
  return texture ?? undefined;
};

/** Contrast added to the quiet zone's aim, for the blending and rounding after the shader. */
const shaderHeadroom = 0.12;

/**
 * The start of a background's shader: its version, precision and the uniforms below, and
 * `quietened(hue, alpha)`, the opacity a pixel of that colour may have where it is. In the zone
 * the mixed colour's luminance is eased towards the limit the text sets rather than cut at it, so
 * the drawing keeps its lights and darks there. `quietHere()` is how far into the zone a pixel
 * is, 0 to 1, for a drawing that dims its own light there first, so bright parts keep their
 * colour rather than fade to grey. Set its uniforms with `shaderUniforms`.
 */
export const shaderHead = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uResolution;
uniform float uPx, uMirror, uFeather, uEllipse, uCorner;
uniform vec3 uGround;
uniform vec2 uLimits;
uniform vec4 uQuiet[4];
uniform int uQuietCount;
float luminance(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return dot(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)),
    vec3(0.2126, 0.7152, 0.0722));
}
float quietDistance(vec2 p, vec4 rect) {
  vec2 extent = max(0.5 * (rect.zw - rect.xy), vec2(1.0));
  vec2 q = abs(p - 0.5 * (rect.xy + rect.zw));
  if (uEllipse > 0.5) {
    vec2 axes = extent * 1.1892;
    vec2 u = q / axes;
    vec2 u2 = u * u;
    float k = sqrt(sqrt(u2.x * u2.x + u2.y * u2.y));
    return (k - 1.0) / max(length(u2 * u / max(k * k * k, 1e-4) / axes), 1e-5);
  }
  float corner = min(uCorner, min(extent.x, extent.y));
  vec2 d = q - extent + corner;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - corner;
}
float quietHere() {
  float quiet = 0.0;
  for (int i = 0; i < uQuietCount; i++)
    quiet = max(quiet, 1.0 - smoothstep(0.0, uFeather, quietDistance(gl_FragCoord.xy / uPx, uQuiet[i])));
  return quiet;
}
float quietened(vec3 c, float a) {
  float quiet = quietHere();
  if (quiet <= 0.0) return a;
  float ground = luminance(uGround);
  float l = luminance(mix(uGround, c, a));
  float limit = l < ground ? uLimits.x : uLimits.y;
  if (limit <= 0.0 || limit >= 1.0) return a;
  float room = limit - ground;
  room = sign(room) * max(abs(room), 1e-4);
  float target = room * tanh((l - ground) / room);
  float low = 0.0;
  float high = a;
  for (int i = 0; i < 9; i++) {
    float middle = 0.5 * (low + high);
    if (abs(luminance(mix(uGround, c, middle)) - ground) <= abs(target)) low = middle;
    else high = middle;
  }
  return mix(a, low, quiet);
}
`;

/**
 * The range of luminance the colour under the text may take: light text caps how bright it gets
 * and dark text how dark. A text colour that isn't readable on the bare ground is left out.
 */
const textLimits = ({ ground, text, muted }: BackgroundPalette): [low: number, high: number] => {
  const bare = luminance(ground) + 0.05;
  const target = quietTextRatio + shaderHeadroom;
  let [low, high] = [0, 1];
  for (const one of [text, muted]) {
    const ink = luminance(one) + 0.05;
    if (Math.max(ink, bare) / Math.min(ink, bare) < 4.5) continue;
    if (ink > bare) high = Math.min(high, ink / target - 0.05);
    else low = Math.max(low, target * ink - 0.05);
  }
  return [low, high];
};

/** The uniforms `shaderHead` declares, for a scene. Colours go from 0 to 1 in a shader. */
export const shaderUniforms = (scene: BackgroundScene<unknown>): Record<string, ShaderValue> => {
  const { palette, quiet, width, height, ratio } = scene;
  const bare = luminance(palette.ground);
  // The clear zone keeps only part of the room the text allows, so what is there is fainter.
  const share = quiet.props.quietZone === "clear" ? quietClearShare : 1;
  const [low, high] = textLimits(palette);
  return {
    uResolution: [Math.round(width * ratio), Math.round(height * ratio)],
    uPx: ratio,
    uMirror: scene.rtl ? 1 : 0,
    uGround: palette.ground.map((channel) => channel / 255),
    uLimits: [
      low > 0 ? bare + (low - bare) * share : 0,
      high < 1 ? bare + (high - bare) * share : 1,
    ],
    // A shader counts up from the bottom of the box.
    uQuiet: [0, 1, 2, 3].flatMap((i) => {
      const rect = quiet.rects[i];
      return rect ? [rect.left, height - rect.bottom, rect.right, height - rect.top] : [0, 0, 0, 0];
    }),
    uQuietCount: quiet.rects.length,
    uFeather: Math.max(1, quiet.props.quietFeather),
    uEllipse: quiet.props.quietShape === "ellipse" ? 1 : 0,
    uCorner: quietCorner(quiet.props.quietPadding),
  };
};

/** The most colours a shader painter mixes. */
const mostColors = 6;

/**
 * The start of a shader painter's code: `shaderHead`, the uniforms `shaderPainter` sets, value
 * noise, and these for its `main`: `place()`, the pixel in box heights from the top left corner,
 * read from the right on right-to-left pages; `blend(t)`, the colours in turn round a loop of
 * length 1; and `show(hue, alpha)`, which softens the quiet zone and writes the pixel.
 */
export const shaderKit = `${shaderHead}
uniform float uTime, uAge, uDark, uCount;
uniform vec3 uColors[${mostColors}], uPointer;
const float TAU = 6.28318530718;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) {
  return 0.53 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.13 * noise(p * 4.1 + 3.7)
    + 0.07 * noise(p * 8.2 + 1.3);
}
mat2 turned(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
vec2 place() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uResolution.y;
  p.x = mix(p.x, uResolution.x / uResolution.y - p.x, uMirror);
  return p;
}
vec3 blend(float t) {
  t = fract(t) * uCount;
  float i = floor(t);
  return mix(uColors[int(i)], uColors[int(mod(i + 1.0, uCount))], smoothstep(0.0, 1.0, t - i));
}
void show(vec3 hue, float alpha) {
  hue = clamp(hue, 0.0, 1.0);
  alpha = clamp(alpha + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0);
  alpha = quietened(hue, alpha);
  outColor = vec4(hue * alpha, alpha);
}
`;

/** A shader painter's moment: its time, its age in real seconds, and the pointer it eases after. */
interface ShaderMoment extends PainterMoment {
  age: number;
  x: number;
  y: number;
  near: number;
}

/**
 * A painter for one shader that starts with `shaderKit`. `uniforms` gives its own; the kit's are
 * set for it. `uTime` starts at `rest`, where the still frame holds it, and runs `speed` times as
 * fast as the clock; `uAge` is seconds since it started. `uPointer` is the pointer in box heights,
 * easing after it, and how much it is there, 0 to 1.
 */
export const shaderPainter = <S>(
  canvas: HTMLCanvasElement,
  fragmentShader: string,
  {
    uniforms,
    speed,
    rest = 20,
    ...more
  }: {
    uniforms(scene: BackgroundScene<S>, time: number): Record<string, ShaderValue>;
    speed?(settings: S): number;
    rest?: number;
  } & Pick<BackgroundPainter<S>, "colors" | "detail">,
): BackgroundPainter<S> | undefined => {
  const surface = shaderSurface(canvas, fragmentShader);
  if (!surface) return undefined;
  let moment: ShaderMoment = { time: rest, age: 0, x: 0.5, y: 0.5, near: 0 };
  return {
    ...more,
    ownQuiet: true,
    advance(seconds, { settings, pointer, width, height, rtl }) {
      moment.time += seconds * (speed?.(settings) ?? 1);
      moment.age += seconds;
      const follow = 1 - Math.exp(-seconds * 4);
      if (pointer.inside) {
        const x = (rtl ? width - pointer.x : pointer.x) / height;
        // It fades in where the pointer is rather than flying there from where it left.
        const jump = moment.near < 0.02 ? 1 : follow;
        moment.x += (x - moment.x) * jump;
        moment.y += (pointer.y / height - moment.y) * jump;
      }
      moment.near += ((pointer.inside ? 1 : 0) - moment.near) * follow;
    },
    draw(scene) {
      const { palette, still } = scene;
      const time = still ? rest : moment.time;
      const colors = palette.colors.slice(0, mostColors);
      surface.set({
        ...shaderUniforms(scene),
        uTime: time,
        uAge: still ? 1000 : moment.age,
        uDark: palette.dark ? 1 : 0,
        uCount: Math.max(1, colors.length),
        uColors: Array.from(
          { length: mostColors },
          (_, index) => colors[index % Math.max(1, colors.length)] ?? palette.text,
        ).flatMap((color) => color.map((channel) => channel / 255)),
        uPointer: [moment.x, moment.y, still ? 0 : moment.near],
        ...uniforms(scene, time),
      });
      surface.draw();
    },
    save: () => ({ ...moment }),
    restore(saved) {
      moment = { ...moment, ...(saved as Partial<ShaderMoment>) };
    },
    release: () => surface.release(),
  };
};
