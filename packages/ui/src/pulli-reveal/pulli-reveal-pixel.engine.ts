// The image in squares. The sharp picture springs in square by square, as a wave from where the
// pointer came in; with a second image the squares first cover the one, then clear to the other.
import { clamp, scatter } from "../../lib/background/background";
import { type CreateReveal, fitted, type RevealScene } from "./pulli-reveal.engine";

/** How much of the reveal each square takes for itself. */
const share = 0.42;

export const createPixel: CreateReveal = (pen) => {
  let size = 24;
  let cols = 0;
  let rows = 0;
  let order = new Float32Array();
  let from = "";
  /** The picture with one pixel for each square, and the whole first picture. */
  let mosaic: HTMLCanvasElement | undefined;
  let whole: HTMLCanvasElement | undefined;

  /** When each square's turn comes, 0 to 1. */
  const arrange = ({ look, origin, width, height, rtl }: RevealScene) => {
    const place = [look.from, origin.x, origin.y, rtl, cols, rows].join();
    if (place === from) return;
    from = place;
    const start = look.from === "centre" ? { x: width / 2, y: height / 2 } : origin;
    const far = Math.hypot(Math.max(start.x, width - start.x), Math.max(start.y, height - start.y));
    order = new Float32Array(cols * rows).map((_, i) => {
      const [col, row] = [i % cols, Math.floor(i / cols)];
      if (look.from === "random") return scatter(i, 9);
      const across = (rtl ? cols - 1 - col : col) / Math.max(1, cols - 1);
      const away =
        look.from === "start"
          ? across
          : Math.hypot((col + 0.5) * size - start.x, (row + 0.5) * size - start.y) / far;
      return clamp(away * 0.86 + scatter(i, 9) * 0.14, 0, 1);
    });
  };

  return {
    sweep: 1.5,
    whole: true,
    prepare(scene) {
      const { width, height, ratio, look, first, last } = scene;
      size = look.cell * 4;
      [cols, rows] = [Math.ceil(width / size), Math.ceil(height / size)];
      mosaic = fitted(first, cols, rows).canvas;
      whole = first === last ? undefined : fitted(first, width * ratio, height * ratio).canvas;
      from = "";
    },
    draw(scene) {
      const { ratio, look, whole: shown } = scene;
      const { canvas } = pen;
      arrange(scene);
      const wide = size * ratio;
      /** A square's size as it springs in: a little past its own, then back. */
      const spring = (at: number) => {
        const left = clamp(at, 0, 1) - 1;
        const push = look.bounce * 4;
        return 1 + (push + 1) * left ** 3 + push * left ** 2;
      };
      const square = (i: number, by: number) => {
        // Half a pixel over its size, so no seam is left between two squares.
        const side = by >= 0.999 && by <= 1.001 ? wide + 1 : wide * by;
        const [x, y] = [((i % cols) + 0.5) * wide, (Math.floor(i / cols) + 0.5) * wide];
        pen.rect(x - side / 2, y - side / 2, side, side);
      };
      const turnOf = (i: number) => (shown * (1 + share) - (order[i] ?? 0)) / share;
      const all = Array.from(order, (_, i) => turnOf(i));
      const tiles = () => {
        if (!mosaic) return;
        pen.imageSmoothingEnabled = false;
        pen.drawImage(mosaic, 0, 0, cols * wide, rows * wide);
      };
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(0, 0, canvas.width, canvas.height);
      if (whole) {
        pen.drawImage(whole, 0, 0);
        pen.save();
        pen.beginPath();
        all.forEach((turn, i) => {
          if (turn > 0) square(i, spring(turn * 2));
        });
        pen.clip();
        tiles();
        pen.restore();
      } else tiles();
      pen.globalCompositeOperation = "destination-out";
      pen.beginPath();
      all.forEach((turn, i) => {
        const at = whole ? turn * 2 - 1 : turn;
        if (at > 0) square(i, spring(at));
      });
      pen.fill();
      pen.globalCompositeOperation = "source-over";
      return false;
    },
  };
};
