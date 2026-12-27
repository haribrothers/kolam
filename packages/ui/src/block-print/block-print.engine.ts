// Draws the block print on a 2D canvas. The motif is inked a few times with different wear, and
// each place on the cloth takes one of those.
import {
  type BackgroundScene,
  canvasPainter,
  entrance,
  inkOf,
  pictureOf,
  type Rgb,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { BlockPrintLook } from "./styles";

type Pen = CanvasRenderingContext2D;

/** Seconds a row takes to stamp, and one stamp to press. */
const rowSeconds = 0.55;
const pressSeconds = 0.22;
/** How many differently worn stamps there are. */
const wears = 4;
const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];

/** The motifs, each in a box 2 × 2 with its middle at 0: \`first\` and \`second\` are the two inks. */
const motifs: Record<BlockPrintLook["motif"], (pen: Pen, first: string, second: string) => void> = {
  paisley(pen, first, second) {
    const mango = new Path2D(
      "M.6-.86C.2-1 .02-.62-.22-.4C-.68-.02-.74.84.02.9C.66.92.8.28.5-.08C.28-.36.34-.6.46-.62C.6-.62.6-.44.5-.42",
    );
    pen.strokeStyle = first;
    pen.lineWidth = 0.085;
    pen.stroke(mango);
    const inside = (size: number, paint: () => void) => {
      pen.save();
      pen.translate(0.02, 0.3);
      pen.scale(size, size);
      pen.translate(-0.02, -0.3);
      paint();
      pen.restore();
    };
    // A row of beads inside the edge, then a smaller mango with a flower in it.
    inside(0.8, () => {
      pen.lineWidth = 0.075;
      pen.setLineDash([0, 0.155]);
      pen.stroke(mango);
      pen.setLineDash([]);
    });
    inside(0.58, () => {
      pen.fillStyle = second;
      pen.fill(mango);
    });
    pen.strokeStyle = first;
    pen.fillStyle = first;
    for (let petal = 0; petal < 6; petal++) {
      const angle = (petal / 6) * round;
      pen.beginPath();
      pen.arc(Math.cos(angle) * 0.14, 0.36 + Math.sin(angle) * 0.14, 0.062, 0, round);
      pen.fill();
    }
  },
  buta(pen, first, second) {
    pen.strokeStyle = first;
    pen.lineWidth = 0.07;
    pen.stroke(
      new Path2D("M-.12.95C.06.6-.02.3 0-.12M.02.42C.2.3.3.2.34.02M-.01.6C-.2.5-.32.4-.36.2"),
    );
    pen.fillStyle = first;
    pen.fill(
      new Path2D(
        "M.02.5C.24.62.5.5.62.2C.36.2.1.28.02.5ZM-.02.7C-.24.82-.52.7-.62.4C-.36.4-.1.48-.02.7Z",
      ),
    );
    pen.beginPath();
    pen.arc(0.35, -0.05, 0.085, 0, round);
    pen.arc(-0.37, 0.12, 0.085, 0, round);
    pen.fill();
    for (let petal = 0; petal < 7; petal++) {
      pen.save();
      pen.translate(0, -0.46);
      pen.rotate((petal / 7) * round);
      pen.fillStyle = second;
      pen.fill(new Path2D("M0-.08C-.22-.2-.2-.42 0-.5C.2-.42.22-.2 0-.08Z"));
      pen.restore();
    }
    pen.fillStyle = first;
    pen.beginPath();
    pen.arc(0, -0.46, 0.1, 0, round);
    pen.fill();
  },
  lotus(pen, first, second) {
    const petal = new Path2D("M0 .5C-.34.22-.28-.36 0-.8C.28-.36.34.22 0 .5Z");
    for (const [angle, size, ink] of [
      [-1.12, 0.92, first],
      [1.12, 0.92, first],
      [-0.6, 0.98, second],
      [0.6, 0.98, second],
      [0, 1.06, first],
    ] as const) {
      pen.save();
      pen.translate(0, 0.42);
      pen.rotate(angle);
      pen.scale(size, size);
      pen.translate(0, -0.5);
      pen.fillStyle = ink;
      pen.fill(petal);
      // The carver leaves a line of bare cloth round each petal and up its middle.
      pen.globalCompositeOperation = "destination-out";
      pen.lineWidth = 0.045;
      pen.stroke(petal);
      pen.stroke(new Path2D("M0 .3V-.38"));
      pen.restore();
    }
    pen.strokeStyle = first;
    pen.lineWidth = 0.065;
    pen.stroke(new Path2D("M-.78.62C-.4.5-.3.74 0 .62C.3.5.4.74.78.62"));
    pen.lineWidth = 0.09;
    pen.setLineDash([0, 0.2]);
    pen.stroke(new Path2D("M-.6.82H.62"));
    pen.setLineDash([]);
  },
};

/** Draws the block print. */
export const createBlockPrint = (canvas: HTMLCanvasElement) => {
  const visit = entrance("block-print");
  let stamps: HTMLCanvasElement[] = [];
  const gridOf = ({ settings: look, width, height }: BackgroundScene<BlockPrintLook>) => {
    const step = look.size * (1 + look.gap);
    return { step, cols: Math.ceil(width / step) + 1, rows: Math.ceil(height / step) + 1 };
  };
  const doneAt = (scene: BackgroundScene<BlockPrintLook>) =>
    gridOf(scene).rows * rowSeconds + pressSeconds;
  return canvasPainter<BlockPrintLook>(canvas, {
    start: () => ({ time: 0 }),
    rest: Number.POSITIVE_INFINITY,
    colors: ({ color, color2 }) => [color, color2].map(tokenColor),
    prepare(scene, moment) {
      const { settings: look, palette, ratio } = scene;
      const [first = black, second = black] = palette.colors;
      stamps = Array.from({ length: wears }, (_, wear) =>
        pictureOf(2, 2, (look.size / 2) * ratio, (pen) => {
          pen.translate(1, 1);
          pen.scale(0.92, 0.92);
          pen.lineCap = "round";
          pen.lineJoin = "round";
          motifs[look.motif](pen, inkOf(first), inkOf(second));
          // Ink that missed: specks all over, and a patch the hand pressed less.
          pen.globalCompositeOperation = "destination-out";
          pen.fillStyle = inkOf(black);
          for (let speck = 0; speck < 130 * look.wear; speck++) {
            const own = (salt: number) => scatter(speck, salt + wear * 7);
            pen.globalAlpha = 0.35 + 0.65 * own(3);
            pen.beginPath();
            pen.arc(own(1) * 2 - 1, own(2) * 2 - 1, 0.008 + 0.026 * own(4) ** 2, 0, round);
            pen.fill();
          }
          pen.globalAlpha = 1;
          const [x, y] = [scatter(wear, 5) * 1.4 - 0.7, scatter(wear, 6) * 1.4 - 0.7];
          const patch = pen.createRadialGradient(x, y, 0, x, y, 0.9);
          patch.addColorStop(0, inkOf(black, 0.5 * look.wear));
          patch.addColorStop(1, inkOf(black, 0));
          pen.fillStyle = patch;
          pen.fillRect(-1.1, -1.1, 2.2, 2.2);
        }),
      );
      if (look.once && moment.time === 0 && visit.played()) moment.time = doneAt(scene);
    },
    advance(seconds, scene, moment) {
      const done = doneAt(scene);
      const before = moment.time - seconds;
      moment.time = before + seconds * scene.settings.speed;
      if (scene.settings.once && before < done && moment.time >= done) visit.finish();
    },
    paint(pen, scene, time) {
      const { settings: look } = scene;
      const { step, cols, rows } = gridOf(scene);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const index = row * 97 + col;
          const own = (salt: number) => scatter(index, salt);
          // The hand moves along the row, not quite in time.
          const age = time - (row + (col + 0.5 * own(1)) / cols) * rowSeconds;
          if (age < 0) continue;
          const press = smooth(age / pressSeconds);
          const x = (col + (row % 2 ? 0.5 : 0)) * step + (own(2) - 0.5) * 0.05 * look.size;
          const y = (row + 0.5) * step + (own(3) - 0.5) * 0.05 * look.size;
          pen.save();
          pen.globalAlpha = look.strength * press * (1 - 0.3 * look.wear * own(4));
          pen.translate(x, y);
          pen.rotate((own(5) - 0.5) * 0.07);
          const size = (1 + 0.12 * (1 - press)) * (row % 2 && look.motif === "paisley" ? -1 : 1);
          pen.scale(size, Math.abs(size));
          const stamp = stamps[index % wears];
          if (stamp) pen.drawImage(stamp, -look.size / 2, -look.size / 2, look.size, look.size);
          pen.restore();
        }
      }
    },
  });
};
