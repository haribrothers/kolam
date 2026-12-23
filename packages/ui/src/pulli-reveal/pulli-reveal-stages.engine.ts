// The image as if it were being made: a wash of its colours, then blocks that get finer, then a
// soft picture, then the sharp one.
import { clamp, inkOf, type Rgb, scatter, smooth } from "../../lib/background/background";
import { blurred, type CreateReveal, fitted, lightness } from "./pulli-reveal.engine";

/** When each step starts and is done, as shares of the whole. */
const steps = {
  wash: [0, 0.1],
  coarse: [0.16, 0.34],
  middle: [0.34, 0.5],
  fine: [0.5, 0.64],
  soft: [0.62, 0.8],
  sharp: [0.8, 1],
} as const;

export const createStages: CreateReveal = (pen) => {
  let first: HTMLCanvasElement | undefined;
  let wash: HTMLCanvasElement | undefined;
  let soft: HTMLCanvasElement | undefined;
  let blocks: { canvas: HTMLCanvasElement; size: number; step: readonly [number, number] }[] = [];

  return {
    sweep: 4.4,
    whole: true,
    stage: (whole) => (whole >= 1 ? "ready" : whole > 0.12 ? "rendering" : "queued"),
    prepare(scene) {
      const { width, height, ratio, look, last } = scene;
      first =
        scene.first === last
          ? undefined
          : fitted(scene.first, width * ratio, height * ratio).canvas;
      wash = blurred(last, width, height, Math.max(width, height) / 5);
      soft = blurred(last, width, height, 9);
      blocks = (
        [
          ["coarse", 8],
          ["middle", 4],
          ["fine", 2],
        ] as const
      ).map(([name, times]) => {
        const size = look.cell * times;
        const { canvas } = fitted(last, Math.ceil(width / size), Math.ceil(height / size));
        return { canvas, size, step: steps[name] };
      });
    },
    draw(scene) {
      const { whole, ratio, width, height, palette } = scene;
      const { canvas } = pen;
      const at = ([from, to]: readonly [number, number]) =>
        clamp((whole - from) / (to - from), 0, 1);
      const cover = (picture: HTMLCanvasElement, alpha: number) => {
        pen.globalAlpha = alpha;
        pen.imageSmoothingEnabled = true;
        pen.imageSmoothingQuality = "high";
        pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
        pen.globalAlpha = 1;
      };
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(0, 0, canvas.width, canvas.height);
      const sharp = smooth(at(steps.sharp));
      if (sharp >= 1 || !wash || !soft) return false;
      const softly = smooth(at(steps.soft));
      if (softly < 1) {
        if (first) cover(first, 1);
        cover(wash, first ? smooth(at(steps.wash)) : 1);
        for (const { canvas: picture, size, step } of blocks) {
          const share = at(step);
          if (share === 0) continue;
          const wide = size * ratio;
          pen.save();
          pen.beginPath();
          // The blocks come in no order, a few at a time, each growing into its place.
          for (let i = 0; i < picture.width * picture.height; i++) {
            const grown = smooth(clamp((share * 1.35 - scatter(i, size)) / 0.35, 0, 1));
            if (grown === 0) continue;
            const side = grown === 1 ? wide + 1 : wide * grown;
            const x = ((i % picture.width) + 0.5) * wide;
            const y = (Math.floor(i / picture.width) + 0.5) * wide;
            pen.rect(x - side / 2, y - side / 2, side, side);
          }
          pen.clip();
          pen.imageSmoothingEnabled = false;
          pen.drawImage(picture, 0, 0, picture.width * wide, picture.height * wide);
          pen.restore();
        }
      }
      if (softly > 0) cover(soft, softly * (1 - sharp));
      // A band of light passes twice while it works.
      const working = clamp((whole - 0.12) / 0.68, 0, 1);
      if (working > 0 && working < 1) {
        const bright = [palette.ground, palette.text].sort(
          (a, b) => lightness(b) - lightness(a),
        )[0] as Rgb;
        const middle = ((working * 2) % 1) * (width + height * 1.4) * ratio - height * 0.7 * ratio;
        const reach = height * 0.45 * ratio;
        const band = pen.createLinearGradient(middle - reach, 0, middle + reach, reach * 0.8);
        band.addColorStop(0, inkOf(bright, 0));
        band.addColorStop(0.5, inkOf(bright, 0.2));
        band.addColorStop(1, inkOf(bright, 0));
        pen.fillStyle = band;
        pen.globalCompositeOperation = "source-atop";
        pen.fillRect(0, 0, canvas.width, canvas.height);
      }
      return false;
    },
  };
};
