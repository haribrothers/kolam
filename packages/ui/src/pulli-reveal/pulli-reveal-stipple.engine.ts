// The image as a fine two-colour dither, which clears cell by cell round the pointer.
import { type Rgb, scatter, smooth } from "../../lib/background/background";
import {
  type CreateReveal,
  type Field,
  makeField,
  printsLight,
  sheetOf,
  tones,
} from "./pulli-reveal.engine";

/** Which pixels are inked: each one's rounding is passed on to its neighbours, less a quarter. */
const dithered = (light: Float32Array, width: number) => {
  const inked = new Uint8Array(light.length);
  for (let i = 0; i < light.length; i++) {
    const bright = (light[i] ?? 0) > 0.5;
    inked[i] = bright ? 0 : 1;
    const rest = ((light[i] ?? 0) - (bright ? 1 : 0)) / 8;
    const col = i % width;
    for (const [dx, dy] of [
      [1, 0],
      [2, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
      [0, 2],
    ] as const) {
      const at = i + dx + dy * width;
      if (col + dx >= 0 && col + dx < width && at < light.length)
        light[at] = (light[at] ?? 0) + rest;
    }
  }
  return inked;
};

export const createStipple: CreateReveal = (pen) => {
  let field: Field = makeField(new Float32Array(), new Float32Array());
  let inked = new Uint8Array();
  let turns = new Float32Array();
  let sheet = sheetOf(1, 1);
  let picture = sheet.pen.createImageData(1, 1);
  let size = 3;

  return {
    prepare(scene) {
      const { width, height, look, first } = scene;
      size = Math.max(1, look.cell / 3);
      const [cols, rows] = [Math.ceil(width / size), Math.ceil(height / size)];
      const { light } = tones(first, cols, rows);
      // Ink on the light parts is the same dither of the picture's negative.
      if (printsLight(scene)) for (let i = 0; i < light.length; i++) light[i] = 1 - (light[i] ?? 0);
      inked = dithered(light, cols);
      sheet = sheetOf(cols, rows);
      picture = sheet.pen.createImageData(cols, rows);
      const count = cols * rows;
      const [x, y] = [new Float32Array(count), new Float32Array(count)];
      turns = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const [col, row] = [i % cols, Math.floor(i / cols)];
        x[i] = (col + 0.5) * size;
        y[i] = (row + 0.5) * size;
        // Two by two go together, so it clears in cells rather than in dust.
        turns[i] = scatter((row >> 1) * 4099 + (col >> 1), 5);
      }
      field = makeField(x, y);
    },
    draw(scene, seconds) {
      const { moving } = field.advance(scene, seconds);
      const [ink = [0, 0, 0], paper = [255, 255, 255]] = scene.palette.colors as Rgb[];
      const { data } = picture;
      for (let i = 0; i < field.size; i++) {
        const [r, g, b] = (inked[i] ? ink : paper) as Rgb;
        const share = field.shown[i] ?? 0;
        const at = i * 4;
        data[at] = r;
        data[at + 1] = g;
        data[at + 2] = b;
        data[at + 3] =
          share === 0 ? 255 : 255 * (1 - smooth((share * 1.3 - (turns[i] ?? 0)) / 0.3));
      }
      sheet.pen.putImageData(picture, 0, 0);
      const { canvas } = sheet;
      const wide = size * scene.ratio;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
      pen.imageSmoothingEnabled = false;
      pen.drawImage(canvas, 0, 0, canvas.width * wide, canvas.height * wide);
      return moving;
    },
  };
};
