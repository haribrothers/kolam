// Draws the ikat on a 2D canvas. Each kind of band is dyed once, thread by thread, as one repeat
// that joins up with itself; the bands are that repeat laid side by side and shifted.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  pictureOf,
  type Rgb,
  scatter,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { IkatBandsLook } from "./styles";

const black: Rgb = [0, 0, 0];
/** How far a band shifts each second, in px. */
const drift = 9;

/** How far from the middle a shape reaches at \`x\`, 0 to 1 across the repeat: 0 is nowhere. */
type Shape = (x: number) => number;
const diamond =
  (size: number): Shape =>
  (x) =>
    Math.max(0, size - Math.abs(x - 0.5) * 2 * 0.98);
/** Diamonds with stepped sides. */
const stepped =
  (size: number): Shape =>
  (x) =>
    Math.max(0, Math.ceil((size - Math.abs(x - 0.5) * 2) * 6) / 6);

/** Each kind of band, from the outside in: its ground, then shapes, each in one of the colours. */
const kinds: { ground: number; shapes: [color: number, shape: Shape][] }[] = [
  {
    ground: 0,
    shapes: [
      [1, diamond(0.98)],
      [2, diamond(0.72)],
      [0, diamond(0.46)],
      [1, diamond(0.2)],
    ],
  },
  {
    ground: 2,
    shapes: [
      [0, (x) => 0.25 + 0.7 * Math.abs(((x * 2) % 1) - 0.5)],
      [1, (x) => 0.02 + 0.5 * Math.abs(((x * 2) % 1) - 0.5)],
    ],
  },
  {
    ground: 1,
    shapes: [
      [2, stepped(0.95)],
      [1, stepped(0.62)],
      [0, stepped(0.36)],
    ],
  },
];

/** Draws the ikat bands. */
export const createIkatBands = (canvas: HTMLCanvasElement) => {
  let bands: HTMLCanvasElement[] = [];
  const prepare = ({ settings: look, palette, ratio }: BackgroundScene<IkatBandsLook>) => {
    const { size } = look;
    const threads = Math.max(24, Math.round(size / 2.5));
    bands = kinds.map(({ ground, shapes }, kind) =>
      pictureOf(size, size, ratio, (pen) => {
        const inks = palette.colors;
        const back = inks[ground] ?? black;
        pen.fillStyle = inkOf(mixRgb(back, palette.ground, 0.15));
        pen.fillRect(0, 0, size, size);
        const wide = size / threads;
        for (let thread = 0; thread < threads; thread++) {
          const x = (thread + 0.5) / threads;
          for (const [layer, [color, shape]] of shapes.entries()) {
            const half = shape(x) * 0.46 * size;
            if (half <= 0) continue;
            // The dye creeps along each thread by its own amount, and fades out at both ends.
            const slip = (scatter(thread, layer + kind * 5) - 0.5) * look.feather * size * 0.14;
            const soft = 1 + look.feather * size * (0.05 + 0.07 * scatter(thread, 20 + layer));
            const [top, foot] = [size / 2 - half + slip - soft, size / 2 + half + slip + soft];
            const tall = Math.max(1, foot - top);
            const edge = Math.min(0.49, soft / tall);
            const dye = pen.createLinearGradient(0, top, 0, foot);
            const ink = inks[color] ?? black;
            dye.addColorStop(0, inkOf(ink, 0));
            dye.addColorStop(edge, inkOf(ink));
            dye.addColorStop(1 - edge, inkOf(ink));
            dye.addColorStop(1, inkOf(ink, 0));
            pen.fillStyle = dye;
            pen.fillRect(thread * wide, top, wide + 0.4, tall);
          }
          // Every other thread is a shade darker, so it reads as cloth.
          if (thread % 2) {
            pen.fillStyle = inkOf(black, 0.07);
            pen.fillRect(thread * wide, 0, wide, size);
          }
        }
      }),
    );
  };
  return canvasPainter<IkatBandsLook>(canvas, {
    start: () => ({ time: 0 }),
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    tints: ({ colors }) => colors.map((color) => mixRgb(color, black, 0.07)),
    period: ({ size, speed }) => (speed > 0 ? size / (drift * speed) : undefined),
    prepare,
    paint(pen, { settings: look, palette, width, height }, time) {
      const { size } = look;
      const down = look.direction === "vertical";
      if (down) {
        // The same cloth, turned a quarter.
        pen.translate(width, 0);
        pen.rotate(Math.PI / 2);
      }
      const [long, deep] = down ? [height, width] : [width, height];
      const rule = Math.max(2, size * 0.05);
      const step = size + rule * 3;
      pen.globalAlpha = look.strength;
      for (let band = 0; band * step < deep; band++) {
        const y = band * step;
        const picture = bands[band % bands.length];
        const shift = (((time * drift * look.speed * (band % 2 ? -1 : 1)) % size) + size) % size;
        // A hair over its own width, so no seam shows where two meet.
        if (picture)
          for (let x = shift - size; x < long; x += size)
            pen.drawImage(picture, x, y, size + 0.75, size);
        // Two plain stripes close the band.
        for (const [index, color] of [2, 1].entries()) {
          pen.fillStyle = inkOf(palette.colors[(color + band) % 3] ?? black);
          pen.fillRect(0, y + size + rule * (0.5 + index * 1.4), long, rule * 0.8);
        }
      }
    },
  });
};
