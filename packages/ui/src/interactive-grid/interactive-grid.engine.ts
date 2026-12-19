// Draws the grid on a 2D canvas. The grid at rest is drawn once; on top of it, each lit cell is
// drawn again by how lit it is.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  type PainterMoment,
  pictureOf,
  type Rgb,
  scatter,
  smooth,
  tokenSeconds,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { InteractiveGridLook } from "./styles";

type Pen = CanvasRenderingContext2D;
const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];
/** How fast a ring spreads, in px a second. */
const ringSpeed = 170;

interface Moment extends PainterMoment {
  /** How lit each cell is, 0 to 1, a row at a time. */
  light: number[];
  cols: number;
  /** Rings on their way out, each with the seconds since it began. */
  rings: { x: number; y: number; age: number }[];
  /** Where the last ring began, and the seconds since. */
  x: number;
  y: number;
  since: number;
}

/** The grid's place: it is centred, so both edges cut it the same. */
const gridOf = ({ settings, width, height }: BackgroundScene<InteractiveGridLook>) => {
  const { size } = settings;
  const [cols, rows] = [Math.ceil(width / size) + 1, Math.ceil(height / size) + 1];
  return { size, cols, rows, left: (width - cols * size) / 2, top: (height - rows * size) / 2 };
};

/** One cell round 0, `lit` from 0 to 1. */
const drawCell = (pen: Pen, look: InteractiveGridLook, colors: Rgb[], lit: number) => {
  const [fill = black, edge = black, rest = black] = colors;
  const { size, cell } = look;
  pen.strokeStyle = inkOf(mixRgb(rest, edge, lit));
  pen.lineWidth = look.lineWidth * (1 + 0.5 * lit);
  pen.lineCap = "round";
  const strong = look.strength * (0.6 + 0.4 * lit);
  if (cell === "square") {
    const half = size / 2;
    pen.beginPath();
    pen.roundRect(-half + 1, -half + 1, size - 2, size - 2, size * 0.1);
    pen.globalAlpha = look.strength * lit;
    pen.fillStyle = inkOf(fill);
    if (lit > 0) pen.fill();
    pen.globalAlpha = strong * (0.6 + 0.4 * lit);
    pen.stroke();
  } else if (cell === "dot") {
    if (lit > 0) {
      pen.globalAlpha = look.strength * lit * 0.45;
      pen.fillStyle = inkOf(fill);
      pen.beginPath();
      pen.arc(0, 0, size * (0.12 + 0.32 * lit), 0, round);
      pen.fill();
    }
    pen.globalAlpha = strong;
    pen.fillStyle = inkOf(mixRgb(rest, edge, lit));
    pen.beginPath();
    pen.arc(0, 0, Math.max(1, size * (0.06 + 0.12 * lit)), 0, round);
    pen.fill();
  } else if (cell === "line") {
    const half = size * (0.24 + 0.14 * lit);
    pen.globalAlpha = strong;
    pen.lineWidth *= 1 + lit;
    pen.beginPath();
    pen.moveTo(-half * 0.7, half * 0.7);
    pen.lineTo(half * 0.7, -half * 0.7);
    pen.stroke();
  } else {
    // A kolam flower: one line that loops out to four sides round a dot.
    const reach = size * (0.36 + 0.06 * lit);
    pen.beginPath();
    for (let petal = 0; petal < 4; petal++) {
      const at = (turn: number, far: number) =>
        [Math.cos(turn) * far * reach, Math.sin(turn) * far * reach] as const;
      const way = (petal / 4) * round;
      if (petal === 0) pen.moveTo(...at(way - round / 8, 0.3));
      pen.bezierCurveTo(
        ...at(way - 0.42, 1.2),
        ...at(way + 0.42, 1.2),
        ...at(way + round / 8, 0.3),
      );
    }
    pen.closePath();
    pen.globalAlpha = look.strength * lit * 0.75;
    pen.fillStyle = inkOf(fill);
    if (lit > 0) pen.fill();
    pen.globalAlpha = strong;
    pen.stroke();
    pen.fillStyle = inkOf(mixRgb(rest, edge, lit));
    pen.beginPath();
    pen.arc(0, 0, size * 0.045, 0, round);
    pen.fill();
  }
};

/** Draws the interactive grid. */
export const createInteractiveGrid = (canvas: HTMLCanvasElement) => {
  let resting: HTMLCanvasElement | undefined;

  /** Lights the cells within `reach` of a place, less the further off they are. */
  const shine = (
    scene: BackgroundScene<InteractiveGridLook>,
    light: number[],
    x: number,
    y: number,
    reach: number,
    strong = 1,
  ) => {
    const { size, cols, rows, left, top } = gridOf(scene);
    const first = (from: number, start: number) =>
      Math.max(0, Math.floor((from - reach - start) / size));
    const last = (from: number, start: number, count: number) =>
      Math.min(count - 1, Math.floor((from + reach - start) / size));
    for (let row = first(y, top); row <= last(y, top, rows); row++) {
      for (let col = first(x, left); col <= last(x, left, cols); col++) {
        const far = Math.hypot(left + (col + 0.5) * size - x, top + (row + 0.5) * size - y);
        const index = row * cols + col;
        // The cell under it is always fully lit, however short the reach.
        const near = far < size * 0.71 ? 1 : smooth(1.15 - far / reach);
        light[index] = Math.max(light[index] ?? 0, near * strong);
      }
    }
  };
  /** Where the wandering light is. */
  const wanderAt = (time: number, { width, height }: { width: number; height: number }) =>
    [
      width * (0.5 + 0.42 * Math.sin(time * 0.43 + 0.6)),
      height * (0.5 + 0.4 * Math.sin(time * 0.61 + 2.2)),
    ] as const;

  return canvasPainter<InteractiveGridLook, Moment>(canvas, {
    start: () => ({ time: 0, light: [], cols: 0, rings: [], x: -1e4, y: 0, since: 10 }),
    colors: ({ color, edgeColor, lineColor }) => [color, edgeColor, lineColor].map(tokenColor),
    prepare(scene, moment) {
      const { settings: look, palette, ratio, width, height } = scene;
      const { size, cols, rows, left, top } = gridOf(scene);
      if (moment.cols !== cols) Object.assign(moment, { cols, light: [] });
      resting = pictureOf(width, height, ratio, (pen) => {
        for (let cell = 0; cell < cols * rows; cell++) {
          pen.save();
          pen.translate(
            left + ((cell % cols) + 0.5) * size,
            top + (Math.floor(cell / cols) + 0.5) * size,
          );
          drawCell(pen, look, palette.colors, 0);
          pen.restore();
        }
      });
    },
    advance(seconds, scene, moment) {
      const { settings: look, pointer } = scene;
      const { size, left, top } = gridOf(scene);
      const fade = seconds / tokenSeconds(canvas, "--duration-slower", 0.48);
      for (const [index, light] of moment.light.entries())
        moment.light[index] = Math.max(0, (light ?? 0) - fade);
      const on = pointer.inside || look.wander;
      const [x, y] = pointer.inside ? [pointer.x, pointer.y] : wanderAt(moment.time, scene);
      if (look.effect !== "ripple") {
        if (on) shine(scene, moment.light, x, y, look.reach);
        return;
      }
      // A ring starts where the pointer is each time it has gone some way, and not too often.
      moment.since += seconds;
      const moved = Math.hypot(x - moment.x, y - moment.y) > size * 2;
      if (on && moved && moment.since > (pointer.inside ? 0.35 : 0.9)) {
        moment.rings.push({ x, y, age: 0 });
        Object.assign(moment, { x, y, since: 0 });
      }
      for (const ring of moment.rings) ring.age += seconds;
      moment.rings = moment.rings.filter(({ age }) => age * ringSpeed < look.reach);
      for (const { x: cx, y: cy, age } of moment.rings) {
        const far = age * ringSpeed;
        const strong = smooth(1.3 - (1.1 * far) / look.reach);
        const steps = Math.max(1, Math.ceil((round * far) / size) * 2);
        for (let step = 0; step < steps; step++) {
          const turn = (step / steps) * round;
          const col = Math.floor((cx + Math.cos(turn) * far - left) / size);
          const row = Math.floor((cy + Math.sin(turn) * far - top) / size);
          const index = row * moment.cols + col;
          if (col < 0 || col >= moment.cols || row < 0 || (row - 1) * size > scene.height) continue;
          moment.light[index] = Math.max(moment.light[index] ?? 0, strong);
        }
      }
    },
    press(x, y, scene, moment) {
      if (scene.still) return;
      if (scene.settings.effect === "ripple") moment.rings.push({ x, y, age: 0 });
      else shine(scene, moment.light, x, y, scene.settings.reach);
    },
    paint(pen, scene, _time, moment) {
      const { settings: look, palette, width, height, still } = scene;
      const { size, cols, rows, left, top } = gridOf(scene);
      let { light } = moment;
      if (still) {
        // A few cells stay lit, so the still grid isn't an empty one.
        light = [];
        for (let spot = 0; spot < 3; spot++) {
          const [x, y] = wanderAt(spot * 2.9, scene);
          shine(scene, light, x, y, look.reach * (0.7 + 0.3 * scatter(spot, 1)), 0.8);
        }
      }
      if (resting) pen.drawImage(resting, 0, 0, width, height);
      const lit = Array.from({ length: cols * rows }, (_, index) => index).filter(
        (index) => (light[index] ?? 0) > 0.01,
      );
      const placeOf = (index: number) =>
        [
          left + ((index % cols) + 0.5) * size,
          top + (Math.floor(index / cols) + 0.5) * size,
        ] as const;
      // The cell at rest is wiped first, so a lit one can turn or grow in its place.
      for (const index of lit) {
        const [x, y] = placeOf(index);
        pen.clearRect(x - size / 2, y - size / 2, size, size);
      }
      for (const index of lit) {
        const share = smooth(light[index] ?? 0);
        pen.save();
        pen.translate(...placeOf(index));
        if (look.effect === "turn") {
          pen.rotate((share * round) / 4);
          // A square draws in as it turns, so its corners stay clear of its neighbours.
          if (look.cell === "square") {
            const room = 1 - 0.28 * Math.sin(share * Math.PI);
            pen.scale(room, room);
          }
        }
        drawCell(pen, look, palette.colors, share);
        pen.restore();
      }
    },
  });
};
