// The image out of focus. It comes into focus under the pointer in two steps, soft and then sharp,
// so it looks like a lens being turned rather than one picture fading over another.
import { smooth } from "../../lib/background/background";
import {
  blurred,
  type CreateReveal,
  type Field,
  makeField,
  type RevealScene,
  sheetOf,
} from "./pulli-reveal.engine";

/** How far apart the places are that say how much shows, in px. */
const gap = 10;

export const createBlur: CreateReveal = (pen) => {
  let field: Field = makeField(new Float32Array(), new Float32Array());
  let far: HTMLCanvasElement | undefined;
  let near: HTMLCanvasElement | undefined;
  let layer = sheetOf(1, 1);
  let mask = sheetOf(1, 1);
  let holes = mask.pen.createImageData(1, 1);

  /** One blurred picture with the places that have come past `from` cut out of it. */
  const cut = (scene: RevealScene, picture: HTMLCanvasElement, from: number, to: number) => {
    const { data } = holes;
    for (let i = 0; i < field.size; i++)
      data[i * 4 + 3] = 255 * smooth(((field.shown[i] ?? 0) - from) / (to - from));
    mask.pen.putImageData(holes, 0, 0);
    const { canvas, pen: brush } = layer;
    brush.globalCompositeOperation = "copy";
    brush.imageSmoothingQuality = "high";
    brush.drawImage(picture, 0, 0, canvas.width, canvas.height);
    brush.globalCompositeOperation = "destination-out";
    const scale = canvas.width / scene.width;
    // The places are the middles of the mask's pixels.
    brush.drawImage(
      mask.canvas,
      -gap * scale,
      -gap * scale,
      mask.canvas.width * gap * scale,
      mask.canvas.height * gap * scale,
    );
    pen.drawImage(canvas, 0, 0, pen.canvas.width, pen.canvas.height);
  };

  return {
    prepare(scene) {
      const { width, height, look, first } = scene;
      const radius = look.cell * 3;
      far = blurred(first, width, height, radius);
      near = blurred(first, width, height, radius / 3);
      layer = sheetOf(width, height);
      const [cols, rows] = [Math.ceil(width / gap) + 2, Math.ceil(height / gap) + 2];
      mask = sheetOf(cols, rows);
      holes = mask.pen.createImageData(cols, rows);
      const [x, y] = [new Float32Array(cols * rows), new Float32Array(cols * rows)];
      for (let i = 0; i < x.length; i++) {
        x[i] = ((i % cols) - 0.5) * gap;
        y[i] = (Math.floor(i / cols) - 0.5) * gap;
      }
      field = makeField(x, y);
    },
    draw(scene, seconds) {
      const { moving } = field.advance(scene, seconds);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
      if (near) cut(scene, near, 0.4, 1);
      if (far) cut(scene, far, 0, 0.6);
      return moving;
    },
  };
};
