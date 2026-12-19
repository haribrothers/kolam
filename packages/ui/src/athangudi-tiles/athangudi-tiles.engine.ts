// Draws the floor on a 2D canvas. Each kind of tile is drawn once; the rest is when each is laid.
import {
  type BackgroundScene,
  canvasPainter,
  entrance,
  inkOf,
  mixRgb,
  pictureOf,
  type Rgb,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { AthangudiTilesLook } from "./styles";

type Pen = CanvasRenderingContext2D;
const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];
const white: Rgb = [255, 255, 255];
/** Seconds the whole floor takes, and one tile to settle. */
const floorSeconds = 6;
const laySeconds = 0.3;

/** The inks of a tile: its ground, and the three colours. */
type Inks = [ground: string, first: string, second: string, third: string];

const disc = (pen: Pen, x: number, y: number, radius: number, ink: string) => {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.arc(x, y, radius, 0, round);
  pen.fill();
};
const corners = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

/** Petals or points round a place, each drawn pointing up from 0. */
const around = (
  pen: Pen,
  x: number,
  y: number,
  count: number,
  size: number,
  path: string,
  ink: string,
  turn = 0,
) => {
  const shape = new Path2D(path);
  pen.fillStyle = ink;
  for (let index = 0; index < count; index++) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(((index + turn) / count) * round);
    pen.scale(size, size);
    pen.fill(shape);
    pen.restore();
  }
};
const petal = "M0 0C-.36-.3-.3-.75 0-1C.3-.75.36-.3 0 0Z";
const point = "M0 0L-.38-.42L0-1L.38-.42Z";

/** The kinds of tile, each in a box 1 × 1. */
const tiles: Record<
  "rosette" | "star" | "plain" | "edge" | "corner",
  (pen: Pen, inks: Inks) => void
> = {
  rosette(pen, [ground, first, second, third]) {
    // Quarter circles at the corners meet those of the tiles beside them.
    for (const [x, y] of corners) {
      disc(pen, x, y, 0.36, third);
      disc(pen, x, y, 0.3, ground);
      disc(pen, x, y, 0.23, second);
      disc(pen, x, y, 0.11, first);
    }
    disc(pen, 0.5, 0.5, 0.37, first);
    disc(pen, 0.5, 0.5, 0.335, ground);
    around(pen, 0.5, 0.5, 8, 0.31, petal, first);
    around(pen, 0.5, 0.5, 8, 0.19, petal, second);
    disc(pen, 0.5, 0.5, 0.055, third);
  },
  star(pen, [ground, first, second, third]) {
    for (const [x, y] of corners) {
      around(pen, x, y, 4, 0.36, point, third);
      disc(pen, x, y, 0.1, second);
    }
    around(pen, 0.5, 0.5, 8, 0.47, point, first);
    disc(pen, 0.5, 0.5, 0.25, ground);
    around(pen, 0.5, 0.5, 8, 0.23, point, second);
    disc(pen, 0.5, 0.5, 0.07, third);
  },
  plain(pen, [ground, first, second]) {
    // A quiet tile: a small square on its corner where four meet, and one in the middle.
    for (const [x, y] of corners) around(pen, x, y, 4, 0.17, "M0 0L-1-1L0-1.5L1-1Z", first);
    disc(pen, 0.5, 0.5, 0.06, second);
    disc(pen, 0.5, 0.5, 0.03, ground);
  },
  edge(pen, [ground, first, second, third]) {
    // The outer side is up. A wave of half circles runs between two ruled bands.
    pen.fillStyle = first;
    pen.fillRect(0, 0, 1, 0.12);
    pen.fillRect(0, 0.88, 1, 0.12);
    pen.fillStyle = second;
    pen.fillRect(0, 0.15, 1, 0.035);
    pen.fillRect(0, 0.815, 1, 0.035);
    for (const x of [0, 1]) {
      disc(pen, x, 0.5, 0.26, third);
      disc(pen, x, 0.5, 0.2, ground);
      disc(pen, x, 0.5, 0.1, second);
    }
    around(pen, 0.5, 0.5, 6, 0.27, petal, first);
    disc(pen, 0.5, 0.5, 0.06, second);
  },
  corner(pen, [ground, first, second, third]) {
    pen.fillStyle = first;
    pen.fillRect(0, 0, 1, 1);
    pen.fillStyle = ground;
    pen.fillRect(0.12, 0.12, 0.88, 0.88);
    disc(pen, 0.56, 0.56, 0.34, third);
    disc(pen, 0.56, 0.56, 0.28, ground);
    around(pen, 0.56, 0.56, 8, 0.26, petal, first);
    disc(pen, 0.56, 0.56, 0.07, second);
  },
};

/** Draws the Athangudi floor. */
export const createAthangudiTiles = (canvas: HTMLCanvasElement) => {
  const visit = entrance("athangudi-tiles");
  let pictures: Partial<Record<keyof typeof tiles, HTMLCanvasElement>> = {};
  const gridOf = ({ settings: look, width, height }: BackgroundScene<AthangudiTilesLook>) => {
    const [cols, rows] = [
      Math.max(1, Math.round(width / look.size)),
      Math.max(1, Math.round(height / look.size)),
    ];
    return { cols, rows, wide: width / cols, tall: height / rows };
  };
  return canvasPainter<AthangudiTilesLook>(canvas, {
    start: () => ({ time: 0 }),
    rest: Number.POSITIVE_INFINITY,
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    // The shine across a tile.
    tints: ({ colors }) =>
      colors.flatMap((color) => [mixRgb(color, white, 0.14), mixRgb(color, black, 0.1)]),
    prepare(scene, moment) {
      const { settings: look, palette, ratio } = scene;
      const { wide, tall } = gridOf(scene);
      const [first = black, second = black, third = black] = palette.colors;
      const ground = mixRgb(palette.ground, second, 0.12);
      const inks: Inks = [inkOf(ground), inkOf(first), inkOf(second), inkOf(third)];
      const kinds =
        look.pattern === "border" ? (["plain", "edge", "corner"] as const) : [look.pattern];
      pictures = {};
      for (const kind of kinds)
        pictures[kind] = pictureOf(1, 1, Math.max(wide, tall) * ratio, (pen) => {
          pen.beginPath();
          pen.rect(0, 0, 1, 1);
          pen.clip();
          pen.fillStyle = inks[0];
          pen.fillRect(0, 0, 1, 1);
          tiles[kind](pen, inks);
          // Polished cement: a little light across the top, a little wear below.
          const shine = pen.createLinearGradient(0, 0, 1, 1);
          shine.addColorStop(0, inkOf(white, 0.14));
          shine.addColorStop(0.5, inkOf(white, 0));
          shine.addColorStop(1, inkOf(black, 0.1));
          pen.fillStyle = shine;
          pen.fillRect(0, 0, 1, 1);
        });
      if (look.once && moment.time === 0 && visit.played()) moment.time = floorSeconds;
    },
    advance(seconds, { settings }, moment) {
      const before = moment.time - seconds;
      moment.time = before + seconds * settings.speed;
      if (settings.once && before < floorSeconds && moment.time >= floorSeconds) visit.finish();
    },
    paint(pen, scene, time) {
      const { settings: look, rtl } = scene;
      const { cols, rows, wide, tall } = gridOf(scene);
      const fromEnd = (look.corner === "end") !== rtl;
      // Nearest the corner first; a hair of difference decides between two as near.
      const order = Array.from({ length: cols * rows }, (_, index) => {
        const [col, row] = [index % cols, Math.floor(index / cols)];
        return {
          col,
          row,
          far: (fromEnd ? cols - 1 - col : col) + row + 0.6 * scatter(index, 3),
          index,
        };
      }).sort((a, b) => a.far - b.far);
      for (const [turn, { col, row, index }] of order.entries()) {
        const age = time - (turn / order.length) * (floorSeconds - laySeconds);
        if (age <= 0) break;
        const down = smooth(age / laySeconds);
        const [left, top, right, foot] = [col === 0, row === 0, col === cols - 1, row === rows - 1];
        let kind: keyof typeof tiles = look.pattern === "border" ? "plain" : look.pattern;
        // Turns a border tile so its outer side faces out.
        let quarter = 0;
        if (look.pattern === "border" && (left || top || right || foot)) {
          kind = (left || right) && (top || foot) ? "corner" : "edge";
          quarter =
            kind === "corner"
              ? top
                ? left
                  ? 0
                  : 1
                : left
                  ? 3
                  : 2
              : top
                ? 0
                : right
                  ? 1
                  : foot
                    ? 2
                    : 3;
        }
        const picture = pictures[kind];
        pen.save();
        pen.globalAlpha = look.strength * down * (0.92 + 0.08 * scatter(index, 5));
        pen.translate((col + 0.5) * wide, (row + 0.5) * tall);
        // It comes down from just above, and settles with a tiny turn.
        const size = 1 + 0.16 * (1 - down);
        pen.rotate((quarter * Math.PI) / 2 + (1 - down) * 0.05);
        pen.scale(size, size);
        const [w, h] =
          quarter % 2
            ? [tall - look.grout, wide - look.grout]
            : [wide - look.grout, tall - look.grout];
        if (picture) pen.drawImage(picture, -w / 2, -h / 2, w, h);
        pen.restore();
      }
    },
  });
};
