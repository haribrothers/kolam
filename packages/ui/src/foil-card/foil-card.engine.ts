// The glitter's specks. Each is a tiny flake lying at an angle of its own, so it catches the light
// only while the card is held just so, and goes out as the card turns on.
import type { FoilLight } from "./styles";

/** The least time between a speck going on and off, in ms, so none changes three times a second. */
const holdFor = 360;

interface Flake {
  x: number;
  y: number;
  /** The light it answers to, as a place on the card. */
  ax: number;
  ay: number;
  size: number;
  ink: number;
  level: number;
  on: boolean;
  since: number;
}

export const createGlitter = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext("2d");
  if (!pen) return undefined;
  const inkFor = (color: string) => {
    canvas.style.color = color;
    return getComputedStyle(canvas).color;
  };
  const inks = [
    inkFor("var(--media-foreground)"),
    inkFor("color-mix(in oklab, var(--foil-1) 45%, var(--media-foreground))"),
  ];
  canvas.style.color = "";
  let state = 108;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  let flakes: Flake[] = [];
  let [width, height, last] = [0, 0, 0];
  const measure = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (w === width && h === height) return;
    [width, height] = [w, h];
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    flakes = Array.from({ length: Math.min(1600, Math.round((w * h) / 70)) }, () => ({
      x: random() * w,
      y: random() * h,
      ax: random() * 1.6 - 0.3,
      ay: random() * 1.6 - 0.3,
      size: 0.7 + random() ** 3 * 2.1,
      ink: random() < 0.7 ? 0 : 1,
      level: 0,
      on: false,
      since: random() * -holdFor,
    }));
  };
  return {
    /** Draws the specks for the light there is. True while one is still going on or out. */
    draw({ lx, ly, on }: FoilLight, time: number) {
      measure();
      const first = last === 0;
      const eased = first ? 1 : 1 - Math.exp(-Math.min(64, time - last) / 90);
      last = time;
      pen.clearRect(0, 0, width, height);
      let moving = false;
      for (const flake of flakes) {
        const [fx, fy] = [flake.x / width, flake.y / height];
        // Near the light more flakes lie the right way; far from it only a few do.
        const gap = Math.hypot(flake.ax - (lx * 1.5 - fx * 0.5), flake.ay - (ly * 1.5 - fy * 0.5));
        const near = 1 - Math.min(1, Math.hypot(fx - lx, fy - ly) / 0.9);
        const lit = gap < 0.05 + 0.13 * near;
        if (lit !== flake.on) {
          if (first || time - flake.since > holdFor) {
            flake.on = lit;
            flake.since = time;
          } else moving = true;
        }
        const to = flake.on ? 1 : 0;
        flake.level += (to - flake.level) * eased;
        if (Math.abs(to - flake.level) > 0.02) moving = true;
        if (flake.level < 0.03) continue;
        const { x, y, size, level, ink } = flake;
        pen.globalAlpha = level * (0.45 + 0.55 * on);
        pen.fillStyle = inks[ink] ?? "white";
        // The larger ones flare into a small star.
        const long = size * (size > 1.7 ? 1 + level * 1.5 : 1);
        pen.beginPath();
        pen.moveTo(x, y - long);
        pen.quadraticCurveTo(x, y, x + long, y);
        pen.quadraticCurveTo(x, y, x, y + long);
        pen.quadraticCurveTo(x, y, x - long, y);
        pen.quadraticCurveTo(x, y, x, y - long);
        if (size <= 1.7) pen.arc(x, y, size * 0.75, 0, Math.PI * 2);
        pen.fill();
      }
      return moving;
    },
    stop() {},
  };
};
