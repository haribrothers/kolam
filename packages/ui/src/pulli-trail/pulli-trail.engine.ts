// What every trail shares: the pointer and what is under it, the point that hangs behind it, the
// colours, the clock that stops when a trail has finished, and the ring of dots a click throws out.
import {
  type BackgroundPalette,
  clamp,
  inkOf,
  mixRgb,
  pixelRatio,
  type Rgb,
  readPalette,
  scatter,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { frameClock, watchTheme } from "../../system/pointer-canvas";
import type { PulliTrailLook } from "./styles";

export interface Spot {
  x: number;
  y: number;
}

/** A button or link under the pointer, by its middle, in CSS pixels. */
export interface Target extends Spot {
  width: number;
  height: number;
  radius: number;
}

export interface TrailScene {
  look: PulliTrailLook;
  /** The section in CSS pixels, and the canvas pixels each one gets. */
  width: number;
  height: number;
  ratio: number;
  palette: BackgroundPalette;
  /** The trail's two colours. */
  color: Rgb;
  color2: Rgb;
  font: string;
  /** The pointer, whether it is over the section, and seconds since it last moved. */
  pointer: Spot & { inside: boolean; rested: number };
  /** The point that hangs behind the pointer, where it was a frame ago, and its speed in px/s. */
  head: Spot & { px: number; py: number; vx: number; vy: number };
  target?: Target;
  /** Where the section was clicked since the last frame. */
  clicks: Spot[];
  /** The pictures that have loaded. */
  images: HTMLImageElement[];
}

export interface TrailDrawing {
  /** The size, the theme or the settings changed. */
  prepare?(scene: TrailScene): void;
  /** The pointer came back after everything had finished. */
  begin?(scene: TrailScene): void;
  /** Moves on and draws. True while the trail isn't over. */
  frame(scene: TrailScene, seconds: number): boolean;
  /** At rest it stays drawn where it is until the pointer leaves. */
  holds?: boolean;
  release?(): void;
}

/** Starts a style on a canvas, or nothing where the browser can't draw it. */
export type CreateTrail = (canvas: HTMLCanvasElement) => TrailDrawing | undefined;

/** A style drawn with a pen: the canvas is clear and measured in CSS pixels at each frame. */
export const withPen =
  (make: (pen: CanvasRenderingContext2D) => TrailDrawing): CreateTrail =>
  (canvas) => {
    const pen = canvas.getContext("2d");
    if (!pen) return undefined;
    const drawing = make(pen);
    const ring = clickRing(pen);
    return {
      ...drawing,
      frame(scene, seconds) {
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.globalAlpha = 1;
        pen.globalCompositeOperation = "source-over";
        pen.clearRect(0, 0, canvas.width, canvas.height);
        pen.scale(scene.ratio, scene.ratio);
        const going = drawing.frame(scene, seconds);
        return ring(scene, seconds) || going;
      },
    };
  };

/** The dots a click throws out, which slow down and shrink away. */
const clickRing = (pen: CanvasRenderingContext2D) => {
  const seconds = 0.6;
  const count = 12;
  let rings: (Spot & { age: number })[] = [];
  return (scene: TrailScene, passed: number): boolean => {
    if (scene.look.clickBurst) rings.push(...scene.clicks.map((spot) => ({ ...spot, age: 0 })));
    pen.globalCompositeOperation = "source-over";
    pen.globalAlpha = 1;
    for (const ring of rings) {
      ring.age += passed;
      const at = clamp(ring.age / seconds, 0, 1);
      for (let i = 0; i < count; i++) {
        const far = (1 - (1 - at) ** 3) * (34 + 26 * scatter(i, 2));
        const turn = ((i + scatter(i, 4) * 0.5) / count) * Math.PI * 2;
        pen.fillStyle = inkOf(i % 2 ? scene.color2 : scene.color);
        pen.beginPath();
        pen.arc(
          ring.x + Math.cos(turn) * far,
          ring.y + Math.sin(turn) * far,
          3.4 * (1 - at) ** 0.7,
          0,
          Math.PI * 2,
        );
        pen.fill();
      }
    }
    rings = rings.filter((ring) => ring.age < seconds);
    return rings.length > 0;
  };
};

export const colorAt = (scene: TrailScene, share: number): Rgb =>
  mixRgb(scene.color, scene.color2, clamp(share, 0, 1));

/** Calls `drop` at every `gap` px the trail's head travels, with the way it went. */
export const every = (
  drop: (spot: Spot, turn: number, index: number) => void,
): { along(scene: TrailScene, gap: number): void; restart(scene: TrailScene): void } => {
  let from: Spot | undefined;
  let index = 0;
  return {
    along({ head }, gap) {
      from ??= { x: head.x, y: head.y };
      // At most 40 a frame, so a pointer thrown across a wide screen doesn't hold the page up.
      for (let i = 0; i < 40; i++) {
        const dx: number = head.x - from.x;
        const dy: number = head.y - from.y;
        const far = Math.hypot(dx, dy);
        if (far < gap) return;
        from = { x: from.x + (dx / far) * gap, y: from.y + (dy / far) * gap };
        drop(from, Math.atan2(dy, dx), index++);
      }
      from = { x: head.x, y: head.y };
    },
    restart({ head }) {
      from = { x: head.x, y: head.y };
    },
  };
};

/** A smooth line through points, on the pen's path. */
export const smoothLine = (pen: CanvasRenderingContext2D, points: readonly Spot[]) => {
  points.forEach((point, i) => {
    if (i === 0) {
      pen.moveTo(point.x, point.y);
      return;
    }
    const [a, b, d] = [
      points[i - 2] ?? (points[i - 1] as Spot),
      points[i - 1] as Spot,
      points[i + 1] ?? point,
    ];
    pen.bezierCurveTo(
      b.x + (point.x - a.x) / 6,
      b.y + (point.y - a.y) / 6,
      point.x - (d.x - b.x) / 6,
      point.y - (d.y - b.y) / 6,
      point.x,
      point.y,
    );
  });
};

/** A chain of points on springs, each pulled along by the one before it. */
export const makeChain = (count: number) => {
  const points = Array.from({ length: count }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  return {
    points,
    gather({ x, y }: Spot) {
      for (const point of points) Object.assign(point, { x, y, vx: 0, vy: 0 });
    },
    /** Moves on in small steps, so stiff springs stay calm on a slow frame. */
    pull(lead: Spot, seconds: number, stiffness: number, damping: number) {
      const steps = Math.ceil(seconds / Math.min(0.004, 0.35 / Math.sqrt(stiffness)));
      const step = seconds / steps;
      for (let s = 0; s < steps; s++) {
        let before: Spot = lead;
        for (const point of points) {
          point.vx += ((before.x - point.x) * stiffness - point.vx * damping) * step;
          point.vy += ((before.y - point.y) * stiffness - point.vy * damping) * step;
          point.x += point.vx * step;
          point.y += point.vy * step;
          before = point;
        }
      }
    },
    /**
     * Moves on so the far end is `lasts` seconds behind. Under 0.7 a slack chain swings past, but
     * every link passes its swing on and the end gets all of them added up, so stay close to it.
     */
    trail(lead: Spot, seconds: number, lasts: number, slack: number) {
      const quick = (2 * slack * count) / lasts;
      this.pull(lead, seconds, quick ** 2, 2 * slack * quick);
    },
    /** How far the end is from the start, along the chain. */
    reach: () =>
      points.reduce((sum, point, i) => {
        const before = points[i - 1] ?? point;
        return sum + Math.hypot(point.x - before.x, point.y - before.y);
      }, 0),
  };
};

export interface Trail {
  update(look: PulliTrailLook): void;
  images(list: HTMLImageElement[]): void;
  /** Follows the pointer while it is seen, and stops and clears while it isn't. */
  run(on: boolean): void;
  stop(): void;
}

/** Starts a trail over a section, following the pointer over all of it. */
export const startTrail = (
  section: HTMLElement,
  layer: HTMLElement,
  canvas: HTMLCanvasElement,
  create: CreateTrail,
  first: PulliTrailLook,
): Trail | undefined => {
  const drawing = create(canvas);
  if (!drawing) return undefined;
  const scene: TrailScene = {
    look: first,
    width: 1,
    height: 1,
    ratio: 1,
    palette: {
      ground: [255, 255, 255],
      text: [0, 0, 0],
      muted: [0, 0, 0],
      dark: false,
      colors: [],
    },
    color: [0, 0, 0],
    color2: [0, 0, 0],
    font: "sans-serif",
    pointer: { x: 0, y: 0, inside: false, rested: 99 },
    head: { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0 },
    clicks: [],
    images: [],
  };
  const { pointer, head } = scene;
  let running = false;
  /** Nothing is on the canvas, so the next move starts a new trail from where it is. */
  let over = true;

  const clock = frameClock((seconds) => {
    pointer.rested += seconds;
    Object.assign(head, { px: head.x, py: head.y });
    const near = scene.look.lag > 0 ? 1 - Math.exp(-seconds / (scene.look.lag * 0.22)) : 1;
    head.x += (pointer.x - head.x) * near;
    head.y += (pointer.y - head.y) * near;
    head.vx = (head.x - head.px) / seconds;
    head.vy = (head.y - head.py) / seconds;
    const going = drawing.frame(scene, seconds);
    scene.clicks = [];
    const far = Math.hypot(pointer.x - head.x, pointer.y - head.y) > 0.3;
    // A trail that has only just begun may have nothing to draw yet, so a pointer that moved a
    // moment ago keeps it alive: without this each small step would start it again.
    const moving = going || far || pointer.rested < 0.12;
    over = !moving && !(drawing.holds && pointer.inside);
    return running && moving;
  });

  const look = () => {
    scene.width = Math.max(1, layer.offsetWidth);
    scene.height = Math.max(1, layer.offsetHeight);
    scene.ratio = pixelRatio();
    scene.palette = readPalette(section, layer, [
      tokenColor(scene.look.color),
      tokenColor(scene.look.color2),
    ]);
    const [color = [0, 0, 0], color2 = color] = scene.palette.colors as Rgb[];
    Object.assign(scene, { color, color2, font: getComputedStyle(layer).fontFamily });
    const [width, height] = [
      Math.round(scene.width * scene.ratio),
      Math.round(scene.height * scene.ratio),
    ];
    if (canvas.width !== width || canvas.height !== height)
      Object.assign(canvas, { width, height });
    drawing.prepare?.(scene);
    if (running && !over) clock.wake();
  };
  look();

  const place = (event: PointerEvent) => {
    const box = layer.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, box };
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !running) return;
    const { x, y, box } = place(event);
    Object.assign(pointer, { x, y, inside: true, rested: 0 });
    if (over) {
      Object.assign(head, { x, y, px: x, py: y, vx: 0, vy: 0 });
      over = false;
      drawing.begin?.(scene);
    }
    const under = (event.target as Element | null)?.closest?.("a, button, [role=button]");
    if (under && section.contains(under) && under !== section) {
      const at = under.getBoundingClientRect();
      scene.target = {
        x: at.left - box.left + at.width / 2,
        y: at.top - box.top + at.height / 2,
        width: at.width,
        height: at.height,
        radius: Math.min(
          at.height / 2,
          Number.parseFloat(getComputedStyle(under).borderRadius) || 0,
        ),
      };
    } else scene.target = undefined;
    clock.wake();
  };
  const leave = () => {
    pointer.inside = false;
    scene.target = undefined;
    if (running && !over) clock.wake();
  };
  const press = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !running) return;
    move(event);
    const { x, y } = place(event);
    scene.clicks.push({ x, y });
  };
  section.addEventListener("pointermove", move);
  section.addEventListener("pointerdown", press);
  section.addEventListener("pointerleave", leave);
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(look) : undefined;
  sizes?.observe(layer);
  const unwatch = watchTheme(look);

  return {
    update(next) {
      scene.look = next;
      look();
    },
    images(list) {
      scene.images = list;
    },
    run(on) {
      running = on;
      if (on) return;
      clock.stop();
      pointer.inside = false;
      over = true;
      // Setting a canvas's size clears it.
      canvas.width = Math.round(scene.width * scene.ratio);
    },
    stop() {
      clock.stop();
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerdown", press);
      section.removeEventListener("pointerleave", leave);
      sizes?.disconnect();
      unwatch();
      drawing.release?.();
    },
  };
};
