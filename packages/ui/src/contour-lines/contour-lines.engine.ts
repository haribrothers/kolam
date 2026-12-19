// Draws the map on a 2D canvas. The land is a few long waves laid over each other, so its height
// anywhere is cheap to work out; a grid over it says where each line crosses.
import {
  canvasPainter,
  inkOf,
  mixRgb,
  type PainterMoment,
  type Rgb,
  scatter,
  smooth,
  tokenSeconds,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { ContourLinesLook } from "./styles";

const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];
/** Seconds until the land is back where it started. */
const lapSeconds = 90;
/** The grid's step, in px. */
const step = 10;

/** The waves the land is made of: which way each runs, how long it is and how fast it moves. */
const waves = Array.from({ length: 8 }, (_, wave) => {
  const angle = (wave / 8) * Math.PI + scatter(wave, 1) * 0.4;
  const turns = (0.75 + 0.9 * scatter(wave, 2)) * round;
  return {
    x: Math.cos(angle) * turns,
    y: Math.sin(angle) * turns,
    from: scatter(wave, 3) * round,
    // A whole number of times each lap, so the laps join.
    laps: (1 + Math.floor(scatter(wave, 4) * 3)) * (wave % 2 ? -1 : 1),
    high: 1 / (1 + wave * 0.12),
  };
});
const highest = 2.4 * Math.sqrt(waves.reduce((sum, { high }) => sum + (high * high) / 2, 0));

interface Moment extends PainterMoment {
  /** How long the land has been moving: it waits for the lines to be drawn. */
  land: number;
}

/** Where each height's line runs: short pieces, as x, y, x, y. */
const trace = (look: ContourLinesLook, width: number, height: number, land: number): number[][] => {
  const [cols, rows] = [Math.ceil(width / step) + 1, Math.ceil(height / step) + 1];
  const ground = new Float32Array(cols * rows);
  for (const wave of waves) {
    const turn = wave.from + (land / lapSeconds) * wave.laps * round;
    // sin(a + b), with a worked out once a column and b once a row.
    const across = Array.from({ length: cols }, (_, col) => {
      const at = (col * step * wave.x) / look.scale + turn;
      return [Math.sin(at) * wave.high, Math.cos(at) * wave.high] as const;
    });
    for (let row = 0; row < rows; row++) {
      const down = (row * step * wave.y) / look.scale;
      const [sin, cos] = [Math.sin(down), Math.cos(down)];
      for (const [col, [a, b]] of across.entries())
        ground[row * cols + col] = (ground[row * cols + col] ?? 0) + a * cos + b * sin;
    }
  }
  const pieces: number[][] = Array.from({ length: look.lines }, () => []);
  // Each height is a whole number here, so a cell knows which lines cross it.
  const at = (index: number) => ((ground[index] ?? 0) / highest / 2 + 0.5) * look.lines - 0.5;
  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < cols - 1; col++) {
      const corner = row * cols + col;
      const [a, b, c, d] = [at(corner), at(corner + 1), at(corner + cols + 1), at(corner + cols)];
      const last = Math.min(look.lines - 1, Math.floor(Math.max(a, b, c, d)));
      for (let line = Math.max(0, Math.ceil(Math.min(a, b, c, d))); line <= last; line++) {
        const [x, y] = [col * step, row * step];
        const own = pieces[line];
        // In order round the cell: its top, right, bottom and left sides.
        const start = own?.length ?? 0;
        if (a < line !== b < line) own?.push(x + ((line - a) / (b - a)) * step, y);
        if (b < line !== c < line) own?.push(x + step, y + ((line - b) / (c - b)) * step);
        if (d < line !== c < line) own?.push(x + ((line - d) / (c - d)) * step, y + step);
        if (a < line !== d < line) own?.push(x, y + ((line - a) / (d - a)) * step);
        // A line touching a corner exactly can leave half a piece, which is dropped.
        if (own && (own.length - start) % 4) own.length = start;
      }
    }
  }
  return pieces;
};

/** Joins short pieces into whole lines, so that each can be drawn from its start to its end. */
const joined = (pieces: number[]): number[][] => {
  const key = (x: number, y: number) => x * 8192 + y;
  const ends = new Map<number, number[]>();
  for (let at = 0; at < pieces.length; at += 2) {
    const place = key(pieces[at] ?? 0, pieces[at + 1] ?? 0);
    const here = ends.get(place);
    if (here) here.push(at);
    else ends.set(place, [at]);
  }
  const used = new Set<number>();
  const follow = (from: number): number[] => {
    const line = [pieces[from] ?? 0, pieces[from + 1] ?? 0];
    for (let at: number | undefined = from; at !== undefined; ) {
      // The other end of this piece, then the piece that carries on from there.
      const end: number = at % 4 ? at - 2 : at + 2;
      used.add(Math.floor(at / 4));
      const [x, y]: number[] = [pieces[end] ?? 0, pieces[end + 1] ?? 0];
      line.push(x ?? 0, y ?? 0);
      at = ends.get(key(x ?? 0, y ?? 0))?.find((next) => !used.has(Math.floor(next / 4)));
    }
    return line;
  };
  const lines: number[][] = [];
  // Lines that leave the box first, from where they enter, then the closed ones.
  for (const alone of [true, false])
    for (const here of ends.values())
      for (const at of here)
        if (!used.has(Math.floor(at / 4)) && (!alone || here.length === 1)) lines.push(follow(at));
  return lines;
};

/** Draws the contour lines. */
export const createContourLines = (canvas: HTMLCanvasElement) => {
  let whole: number[][][] | undefined;
  return canvasPainter<ContourLinesLook, Moment>(canvas, {
    start: () => ({ time: 0, land: 0 }),
    rest: Number.POSITIVE_INFINITY,
    colors: ({ color, color2 }) => [color, color2].map(tokenColor),
    period: ({ speed }) => (speed > 0 ? lapSeconds / speed : undefined),
    prepare() {
      whole = undefined;
    },
    advance(seconds, { settings }, moment) {
      if (moment.time > tokenSeconds(canvas, "--duration-trace", 1.2))
        moment.land += seconds * settings.speed;
    },
    paint(pen, { settings: look, palette, width, height, still }, time, { land }) {
      const [low = black, high = black] = palette.colors;
      const share = time / tokenSeconds(canvas, "--duration-trace", 1.2);
      const pieces = trace(look, width, height, still ? 0 : land);
      if (share < 1) whole ??= pieces.map(joined);
      else whole = undefined;
      pen.lineCap = "round";
      for (const [line, own] of pieces.entries()) {
        if (!own.length) continue;
        const main = line % 5 === 2;
        pen.strokeStyle = inkOf(mixRgb(low, high, line / Math.max(1, look.lines - 1)));
        pen.globalAlpha = look.strength * (main ? 1 : 0.6);
        pen.lineWidth = look.lineWidth * (main ? 1.8 : 1);
        pen.beginPath();
        if (whole) {
          for (const run of whole[line] ?? []) {
            const points = run.length / 2 - 1;
            const reach = smooth(share) * points;
            pen.moveTo(run[0] ?? 0, run[1] ?? 0);
            for (let point = 1; point < reach + 1 && point <= points; point++) {
              // The last piece is drawn part of its way.
              const part = Math.min(1, reach + 1 - point);
              const [x0 = 0, y0 = 0, x = 0, y = 0] = run.slice(point * 2 - 2, point * 2 + 2);
              pen.lineTo(x0 + (x - x0) * part, y0 + (y - y0) * part);
            }
          }
        } else {
          for (let at = 0; at < own.length; at += 4) {
            pen.moveTo(own[at] ?? 0, own[at + 1] ?? 0);
            pen.lineTo(own[at + 2] ?? 0, own[at + 3] ?? 0);
          }
        }
        pen.stroke();
      }
    },
  });
};
