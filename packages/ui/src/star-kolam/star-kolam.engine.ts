// Draws the sky on a 2D canvas. Everything comes from the time alone: where each kolam sits, how
// far its line has run and how bright each star is.
import {
  type BackgroundScene,
  canvasPainter,
  clamp,
  inkOf,
  scatter,
  smooth,
} from "../../lib/background/background";
import { drawStretch, type Kolam, makeKolam } from "../../lib/kolam-lines/kolam-lines";
import { tokenColor } from "../../system/color";
import type { StarKolamLook } from "./styles";

const round = Math.PI * 2;
/** How many places in the sky take turns to hold a kolam. */
const places = 7;
const black = [0, 0, 0] as const;

/** Where a place is, as shares of the box: round its edge, clear of a headline in the middle. */
const spot = (index: number, seed: number): [number, number] => {
  const angle = (((index * 3) % places) / places + 0.06 * scatter(index, seed)) * round;
  return [0.5 + 0.36 * Math.cos(angle), 0.5 + 0.3 * Math.sin(angle)];
};

/** Draws the star kolam. */
export const createStarKolam = (canvas: HTMLCanvasElement) => {
  let figures: Kolam[] = [];
  const build = ({ settings: look }: BackgroundScene<StarKolamLook>) => {
    figures = Array.from({ length: places }, (_, index) =>
      makeKolam({
        grid: index % 2 ? "square" : "diamond",
        cols: index % 2 ? 3 : 2,
        rows: index % 2 ? 3 : 2,
        symmetry: "four-way",
        loops: 1,
        curve: 0.8,
        seed: look.seed + index * 31,
        unit: look.figureSize / (index % 2 ? 3.2 : 5),
      }),
    );
  };
  return canvasPainter<StarKolamLook>(canvas, {
    start: () => ({ time: 0 }),
    rest: ({ figureEvery }) => figureEvery * 0.6,
    colors: ({ starColor, color }) => [starColor, color].map(tokenColor),
    prepare: build,
    paint(pen, { settings: look, palette, width, height, coarse, still }, time) {
      const [star = black, line = black] = palette.colors;
      const turn = Math.floor(time / look.figureEvery);
      const into = time / look.figureEvery - turn;
      const now = turn % places;

      // The stars, some of them larger. Each has a pace of its own, two seconds a blink at most.
      const blink = (index: number) =>
        still
          ? 0.75
          : 0.5 +
            0.5 *
              Math.sin((time * round) / (2.2 + 4 * scatter(index, 3)) + scatter(index, 4) * round);
      const dot = (x: number, y: number, size: number, bright: number) => {
        pen.globalAlpha = clamp(bright * look.strength, 0, 1);
        pen.beginPath();
        pen.arc(x, y, size, 0, round);
        pen.fill();
      };
      pen.fillStyle = inkOf(star);
      const count = Math.round(look.stars / (coarse ? 2 : 1));
      for (let index = 0; index < count; index++) {
        const big = scatter(index, look.seed + 5);
        const size = look.starSize * (0.5 + 0.9 * big * big);
        const bright = (0.4 + 0.6 * big) * (1 - look.twinkle * (1 - blink(index)) * 0.8);
        const [x, y] = [scatter(index, look.seed) * width, scatter(index, look.seed + 1) * height];
        dot(x, y, size, bright);
        if (big < 0.93) continue;
        // The brightest have four fine rays.
        const ray = size * (3 + 2 * blink(index));
        pen.globalAlpha *= 0.5;
        pen.fillRect(x - ray, y - 0.25, ray * 2, 0.5);
        pen.fillRect(x - 0.25, y - ray, 0.5, ray * 2);
      }

      // Each kolam's dots are stars too: they brighten as the line finds them.
      const wide = look.figureSize * 0.6;
      for (const [index, figure] of figures.entries()) {
        const [sx, sy] = spot(index, look.seed);
        const cx = clamp(sx * width, Math.min(wide, width / 2), Math.max(width - wide, width / 2));
        const cy = clamp(
          sy * height,
          Math.min(wide, height / 2),
          Math.max(height - wide, height / 2),
        );
        const joined = index === now ? smooth((into - 0.06) / 0.4) : 0;
        const shown =
          index === now ? smooth((into - 0.06) / 0.08) * (1 - smooth((into - 0.72) / 0.24)) : 0;
        pen.save();
        pen.translate(cx, cy);
        pen.fillStyle = inkOf(star);
        for (let at = 0; at < figure.dots.length; at += 2)
          dot(
            figure.dots[at] ?? 0,
            figure.dots[at + 1] ?? 0,
            look.starSize * (1 + 0.6 * shown),
            0.35 + 0.25 * blink(at + index) + 0.4 * shown,
          );
        if (shown > 0) {
          pen.lineCap = "round";
          pen.strokeStyle = inkOf(line);
          for (const loop of figure.loops) {
            pen.beginPath();
            drawStretch(loop, loop.start, loop.start + loop.total * joined, () => pen);
            // A wide faint pass under the line is its glow.
            pen.globalAlpha = shown * look.strength * 0.16;
            pen.lineWidth = 7;
            pen.stroke();
            pen.globalAlpha = shown * look.strength;
            pen.lineWidth = 1.5;
            pen.stroke();
          }
        }
        pen.restore();
      }
    },
  });
};
