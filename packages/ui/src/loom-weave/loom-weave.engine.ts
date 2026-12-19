// Draws the loom on a 2D canvas. The cloth repeats every few threads, so one repeat is drawn
// once, bare and woven, and the rest is laying it out and showing as much as the shuttle has passed.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  pictureOf,
  type Rgb,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { LoomWeaveLook } from "./styles";

/** Threads in one repeat, each way. */
const repeat = 24;
/** Seconds a row takes, the most the whole cloth takes, and the seconds the finished cloth holds and fades. */
const rowSeconds = { slow: 0.5, normal: 0.26, fast: 0.13 };
const clothSeconds = { slow: 24, normal: 12, fast: 6 };
const holdSeconds = 3.5;
const fadeSeconds = 1;
const black: Rgb = [0, 0, 0];
const white: Rgb = [255, 255, 255];

/** Which colour each thread of a repeat is: broad bands crossed by narrow ones, as in a check. */
const colorOf = (thread: number): number =>
  thread < 8 ? 0 : thread === 10 || thread === 13 ? 1 : thread < 16 ? 2 : thread % 4 === 1 ? 1 : 0;

/** Whether the crossing thread goes over the hanging one. */
const isOver = (weave: LoomWeaveLook["weave"], column: number, row: number): boolean => {
  if (weave === "plain") return (column + row) % 2 === 0;
  if (weave === "twill") return (column + row) % 4 < 2;
  // The slant turns back every twelve threads, both ways, which makes diamonds.
  const fold = (thread: number) => Math.abs((thread % 12) - 6);
  return (fold(column) + fold(row)) % 4 < 2;
};

/** Draws the loom weave. */
export const createLoomWeave = (canvas: HTMLCanvasElement) => {
  let [bare, woven]: (HTMLCanvasElement | undefined)[] = [];
  const prepare = ({ settings: look, palette, ratio }: BackgroundScene<LoomWeaveLook>) => {
    const inks = palette.colors;
    const { size } = look;
    const side = repeat * size;
    /** A stretch of thread, round across its width and darker where it goes under. */
    const thread = (
      pen: CanvasRenderingContext2D,
      color: Rgb,
      x: number,
      y: number,
      across: boolean,
      under: number,
    ) => {
      const light = across
        ? pen.createLinearGradient(0, y, 0, y + size)
        : pen.createLinearGradient(x, 0, x + size, 0);
      const dim = mixRgb(color, black, under);
      light.addColorStop(0, inkOf(mixRgb(dim, black, 0.28)));
      light.addColorStop(0.35, inkOf(mixRgb(dim, white, 0.14)));
      light.addColorStop(1, inkOf(mixRgb(dim, black, 0.32)));
      pen.fillStyle = light;
      const gap = size * 0.05;
      if (across) pen.fillRect(x, y + gap, size, size - gap * 2);
      else pen.fillRect(x + gap, y, size - gap * 2, size);
    };
    const ink = (index: number) => inks[colorOf(index)] ?? black;
    const each = (draw: (column: number, row: number) => void) => {
      for (let cell = 0; cell < repeat * repeat; cell++)
        draw(cell % repeat, Math.floor(cell / repeat));
    };
    bare = pictureOf(side, size, ratio, (pen) => {
      for (let column = 0; column < repeat; column++)
        thread(pen, ink(column), column * size, 0, false, 0.12);
    });
    woven = pictureOf(side, side, ratio, (pen) =>
      each((column, row) => {
        const over = isOver(look.weave, column, row);
        const [x, y] = [column * size, row * size];
        thread(pen, over ? ink(column) : ink(row), x, y, !over, 0.4);
        thread(pen, over ? ink(row) : ink(column), x, y, over, 0);
      }),
    );
  };
  return canvasPainter<LoomWeaveLook>(canvas, {
    start: () => ({ time: 0 }),
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    // The light along a thread, and where it dips under another.
    tints: ({ colors }) =>
      colors.flatMap((color) => [mixRgb(color, white, 0.14), mixRgb(color, black, 0.59)]),
    prepare,
    paint(pen, { settings: look, palette, width, height, still }, time) {
      const { size } = look;
      const side = repeat * size;
      const rows = Math.ceil(height / size);
      const weaving = Math.min(rows * rowSeconds[look.speed], clothSeconds[look.speed]);
      const into = still ? weaving : time % (weaving + holdSeconds + fadeSeconds);
      const at = Math.min(rows, (into / weaving) * rows);
      const row = Math.floor(at);
      const fading = 1 - smooth((into - weaving - holdSeconds) / fadeSeconds);
      const cover = (picture: HTMLCanvasElement | undefined, tall: number) => {
        if (!picture) return;
        for (let y = 0; y < height; y += tall)
          for (let x = 0; x < width; x += side) pen.drawImage(picture, x, y, side, tall);
      };
      // The hanging threads wait, thin and faint, for the row to reach them.
      if (row < rows || fading < 1) {
        pen.globalAlpha = look.strength * 0.32;
        pen.save();
        pen.beginPath();
        pen.moveTo(0, 0);
        for (let x = 0; x < width; x += size) {
          pen.lineTo(x + size * 0.3, 0);
          pen.lineTo(x + size * 0.3, height);
          pen.lineTo(x + size * 0.7, height);
          pen.lineTo(x + size * 0.7, 0);
        }
        pen.clip();
        for (let y = 0; y < height; y += side) {
          if (bare) for (let x = 0; x < width; x += side) pen.drawImage(bare, x, y, side, side);
        }
        pen.restore();
      }
      // The shuttle goes one way and comes back the other.
      const share = smooth(at - row);
      const back = row % 2 === 1;
      pen.save();
      pen.beginPath();
      pen.rect(0, 0, width, row * size);
      if (row < rows) pen.rect(back ? width * (1 - share) : 0, row * size, width * share, size);
      pen.clip();
      pen.globalAlpha = look.strength * fading;
      cover(woven, side);
      pen.restore();
      if (row >= rows) return;
      const x = back ? width * (1 - share) : width * share;
      const y = (row + 0.5) * size;
      const long = Math.max(26, size * 3);
      pen.globalAlpha = Math.min(1, look.strength * 1.2);
      pen.fillStyle = inkOf(palette.colors[colorOf(row % repeat)] ?? black);
      pen.beginPath();
      pen.moveTo(x - long / 2, y);
      pen.quadraticCurveTo(x, y - size * 0.95, x + long / 2, y);
      pen.quadraticCurveTo(x, y + size * 0.95, x - long / 2, y);
      pen.fill();
    },
  });
};
