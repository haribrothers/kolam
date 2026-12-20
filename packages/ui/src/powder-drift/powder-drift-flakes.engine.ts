// Snow in real pixels. Each flake is a small picture of whole pixels, stamped on the canvas's own
// pixel grid with no smoothing, so every edge stays sharp: large and bright in front, small, slow
// and dim behind. With `accumulate` it settles in soft drifts along the bottom.
import {
  type BackgroundScene,
  type CreatePainter,
  canvasPainter,
  type Rgb,
  scatter,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { PowderDriftLook } from "./styles";

const mostFlakes = 1200;
/** Seconds the entrance spreads the flakes in over. */
const introSpread = 1.2;
/** How high the drifts grow at most, as a share of the box, and how fast they melt. */
const highest = 0.14;
const melt = 0.004;

// Each flake as rows of pixels, `#` lit and `+` half lit, from the nearest to the farthest.
const crystal = [
  ["#..#..#", ".#.#.#.", "..+#+..", "###.###", "..+#+..", ".#.#.#.", "#..#..#"],
  ["#.#", ".#.", "#.#"],
  [".#.", "###", ".#."],
  ["#"],
];
const square = [["####", "####", "####", "####"], ["###", "###", "###"], ["##", "##"], ["#"]];
const round = [
  [".###.", "#####", "#####", "#####", ".###."],
  [".#.", "###", ".#."],
  ["##", "##"],
  ["#"],
];
const shapes = { crystal, square, round };

interface Snow {
  time: number;
  /** Each flake's place as a share of the box, and how far the pointer has pushed it, in box heights. */
  x: number[];
  y: number[];
  push: number[];
  rise: number[];
  /** The height of the drifts in each column, as a share of the box. */
  pile: number[];
  /** Clicks already answered, by their place, and the gusts they made. */
  gusts: { x: number; y: number; age: number }[];
  placed: boolean;
}

const start = (): Snow => ({
  time: 0,
  x: [],
  y: [],
  push: [],
  rise: [],
  pile: [],
  gusts: [],
  placed: false,
});

/** Each flake's own depth, 0 far to 1 near, its sway, and whether it is a small or a large one. */
const depthOf = (i: number) => scatter(i, 21) ** 1.6;

/** One stamp, cached for each shape, pixel size and colour. */
const stamps = new Map<string, HTMLCanvasElement>();
const stampOf = (rows: string[], unit: number, color: Rgb) => {
  const key = `${rows.join("/")}:${unit}:${color.join(",")}`;
  let canvas = stamps.get(key);
  if (canvas) return canvas;
  canvas = document.createElement("canvas");
  canvas.width = (rows[0]?.length ?? 1) * unit;
  canvas.height = rows.length * unit;
  const pen = canvas.getContext("2d");
  rows.forEach((line, y) => {
    [...line].forEach((mark, x) => {
      if (!pen || mark === ".") return;
      pen.fillStyle = `rgba(${color.join(",")},${mark === "#" ? 1 : 0.5})`;
      pen.fillRect(x * unit, y * unit, unit, unit);
    });
  });
  if (stamps.size > 200) stamps.clear();
  stamps.set(key, canvas);
  return canvas;
};

const countOf = ({ settings: look, coarse }: BackgroundScene<PowderDriftLook>) =>
  Math.min(mostFlakes, Math.round(look.count * (coarse ? 0.5 : 1)));

/** How fast each flake falls, in box heights a second. */
const fallOf = (look: PowderDriftLook, depth: number) =>
  (0.025 + 0.11 * depth ** (0.5 + look.depth)) * look.gravity * look.speed;

const place = (snow: Snow, scene: BackgroundScene<PowderDriftLook>) => {
  const n = countOf(scene);
  if (snow.placed && snow.x.length === n) return;
  const intro = scene.settings.intro;
  for (let i = snow.x.length; i < n; i++) {
    snow.x.push(scatter(i, 22));
    // Gathering in, they all start above the box and fall into it.
    snow.y.push(intro === "gather" && !scene.still ? -scatter(i, 23) * 1.1 : scatter(i, 23));
    snow.push.push(0);
    snow.rise.push(0);
  }
  snow.x.length = snow.y.length = snow.push.length = snow.rise.length = n;
  snow.placed = true;
};

const pileAt = (snow: Snow, x: number) =>
  snow.pile[Math.min(snow.pile.length - 1, Math.max(0, Math.floor(x * snow.pile.length)))] ?? 0;

export const createFlakes: CreatePainter<PowderDriftLook> = (canvas) =>
  canvasPainter<PowderDriftLook, Snow>(canvas, {
    start,
    rest: 30,
    colors: ({ color1, color2, color3 }) => [color1, color2, color3].map(tokenColor),
    prepare(scene, snow) {
      place(snow, scene);
      const columns = Math.max(8, Math.round(scene.width / 6));
      if (snow.pile.length !== columns) snow.pile = Array.from({ length: columns }, () => 0);
    },
    advance(seconds, scene, snow) {
      const { settings: look, pointer, width, height } = scene;
      const time = Math.min(seconds, 0.1);
      place(snow, scene);
      const wide = width / height;
      const reach = look.pointerRadius / height;
      const [hx, hy] = [pointer.x / height, pointer.y / height];
      const hand = pointer.inside && look.pointer !== "none" && look.pointer !== "parallax";
      snow.gusts = snow.gusts.map((g) => ({ ...g, age: g.age + time })).filter((g) => g.age < 1.6);
      for (let i = 0; i < snow.x.length; i++) {
        const depth = depthOf(i);
        let y = (snow.y[i] ?? 0) + fallOf(look, depth) * time;
        let x = snow.x[i] ?? 0;
        x += ((look.wind * 0.06 * (0.4 + depth)) / wide) * time * look.speed;
        let push = (snow.push[i] ?? 0) * Math.exp(-time * 1.6);
        let rise = (snow.rise[i] ?? 0) * Math.exp(-time * 1.6);
        if (hand) {
          // The pointer brushes them aside, the near ones more, or draws them in.
          const dx = x * wide + push - hx;
          const dy = y + rise - hy;
          const far = Math.hypot(dx, dy) + 1e-4;
          if (far < reach) {
            const k = (1 - far / reach) ** 2 * look.pointerStrength * time * 1.8 * (0.4 + depth);
            const sign = look.pointer === "attract" ? -0.5 : 1;
            push += (dx / far) * k * reach * sign * 3;
            rise += (dy / far) * k * reach * sign * 1.5;
          }
        }
        for (const g of snow.gusts) {
          const dx = x * wide + push - g.x;
          const dy = y + rise - g.y;
          const far = Math.hypot(dx, dy) + 1e-4;
          const front = Math.abs(far - g.age * 0.6);
          if (front > 0.08) continue;
          const k = (1 - front / 0.08) * (1 - g.age / 1.6) * time * 0.9;
          push += (dx / far) * k;
          rise += (dy / far) * k - k * 0.4;
        }
        const floor = 1 - (look.accumulate ? pileAt(snow, x) : 0);
        if (y + rise > floor || x < -0.1 || x > 1.1) {
          if (look.accumulate && y + rise > floor) {
            // It settles where it lands and spreads a little into the columns beside it.
            const c = Math.floor(Math.min(0.999, Math.max(0, x)) * snow.pile.length);
            const add = 0.0035 * (0.4 + depth);
            for (const [at, share] of [
              [c - 1, 0.25],
              [c, 0.5],
              [c + 1, 0.25],
            ] as const)
              if (snow.pile[at] !== undefined)
                snow.pile[at] = Math.min(highest, (snow.pile[at] ?? 0) + add * share);
          }
          y = -0.03 - scatter(i, snow.time) * 0.05;
          x = scatter(i + 0.5, snow.time);
          [push, rise] = [0, 0];
        }
        snow.x[i] = x < -0.1 ? x + 1.2 : x > 1.1 ? x - 1.2 : x;
        snow.y[i] = y;
        snow.push[i] = push;
        snow.rise[i] = rise;
      }
      if (look.accumulate) snow.pile = snow.pile.map((h) => Math.max(0, h - melt * time * h * 10));
    },
    press(x, y, { settings: look, height }, snow) {
      if (look.clickBurst)
        snow.gusts = [...snow.gusts, { x: x / height, y: y / height, age: 0 }].slice(-3);
    },
    paint(pen, scene, time, snow) {
      const { settings: look, width, height, ratio, palette, still } = scene;
      place(snow, scene);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.imageSmoothingEnabled = false;
      const unit = Math.max(1, Math.round(look.pixelSize * ratio));
      const wide = width / height;
      const [W, H] = [width * ratio, height * ratio];
      const set = shapes[look.flake];
      const colors = palette.colors;
      const age = still || look.intro === "none" ? 99 : snow.time;
      const parallax = look.pointer === "parallax" && scene.pointer.inside;
      for (let i = 0; i < snow.x.length; i++) {
        const depth = depthOf(i);
        // The nearest are the large crystals; how many depends on the size variety.
        const pick = Math.min(3, Math.floor((1 - depth) * (1 + 3 * look.sizeVariety) + 0.3));
        const rows = set[Math.max(0, Math.min(3, pick))] ?? ["#"];
        const swing =
          Math.sin(time * (0.5 + scatter(i, 24)) * look.speed + scatter(i, 25) * 6.3) *
          look.sway *
          0.02 *
          (0.4 + depth);
        let x = (snow.x[i] ?? 0) * wide + swing + (snow.push[i] ?? 0);
        let y = (snow.y[i] ?? 0) + (snow.rise[i] ?? 0);
        if (still) y = scatter(i, 23);
        if (parallax) {
          x += (0.5 * wide - scene.pointer.x / height) * 0.05 * depth * look.pointerStrength;
          y += (0.5 - scene.pointer.y / height) * 0.03 * depth * look.pointerStrength;
        }
        const spread = look.colorSpread;
        const hue =
          spread === "depth"
            ? 1 - depth
            : spread === "pointer"
              ? Math.min(
                  1,
                  Math.hypot(x - scene.pointer.x / height, y - scene.pointer.y / height) / 0.8,
                )
              : scatter(i, 26);
        const color = colors[Math.min(colors.length - 1, Math.floor(hue * colors.length))] ?? [
          255, 255, 255,
        ];
        const stamp = stampOf(rows, unit, color);
        // Snapped to the grid of pixels, so a flake is never smoothed across two.
        const px = Math.round((x * H - stamp.width / 2) / unit) * unit;
        const py = Math.round((y * H - stamp.height / 2) / unit) * unit;
        if (px < -stamp.width || px > W || py < -stamp.height || py > H) continue;
        const show = Math.min(1, Math.max(0, (age - scatter(i, 27) * introSpread) / 0.3));
        pen.globalAlpha = look.opacity * show * (0.3 + 0.7 * depth ** (0.3 + look.depth));
        pen.drawImage(stamp, px, py);
      }
      if (look.accumulate) {
        // The drifts: whole pixels too, brightest along their top.
        const columns = snow.pile.length;
        const heights = still
          ? snow.pile.map(
              (_, c) => highest * (0.45 + 0.35 * Math.sin(c * 0.09) * Math.sin(c * 0.031 + 1)),
            )
          : snow.pile;
        const color = colors[0] ?? [255, 255, 255];
        for (let c = 0; c < columns; c++) {
          const tall = Math.round(((heights[c] ?? 0) * H) / unit) * unit;
          if (tall <= 0) continue;
          const left = Math.round(((c / columns) * W) / unit) * unit;
          const right = Math.round((((c + 1) / columns) * W) / unit) * unit;
          pen.globalAlpha = look.opacity * 0.85;
          pen.fillStyle = `rgb(${color.join(",")})`;
          pen.fillRect(left, H - tall, right - left, unit);
          pen.globalAlpha = look.opacity * 0.5;
          pen.fillRect(left, H - tall + unit, right - left, tall - unit);
        }
      }
      pen.globalAlpha = 1;
    },
  });
