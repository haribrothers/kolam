// Draws the petals on a 2D canvas. Each kind of petal is drawn once, on a small canvas of its own,
// and stamped where the time puts it.
import {
  type BackgroundPalette,
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  pictureOf,
  type Rgb,
  scatter,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { PetalDriftLook } from "./styles";

const round = Math.PI * 2;
const white: Rgb = [255, 255, 255];
const black: Rgb = [0, 0, 0];

type Pen = CanvasRenderingContext2D;

/** One marigold petal, its base at the bottom and a ruffled edge at the top, in a box 2 × 2. */
const marigold = (pen: Pen, tip: Rgb, base: Rgb) => {
  const light = pen.createLinearGradient(0, 0.95, 0, -0.9);
  light.addColorStop(0, inkOf(mixRgb(base, black, 0.12)));
  light.addColorStop(0.45, inkOf(mixRgb(base, tip, 0.6)));
  light.addColorStop(1, inkOf(mixRgb(tip, white, 0.15)));
  pen.fillStyle = light;
  pen.beginPath();
  pen.moveTo(0, 0.95);
  pen.bezierCurveTo(-0.28, 0.5, -0.78, 0.1, -0.66, -0.5);
  pen.quadraticCurveTo(-0.58, -0.82, -0.36, -0.7);
  pen.quadraticCurveTo(-0.2, -0.98, 0, -0.78);
  pen.quadraticCurveTo(0.2, -0.98, 0.36, -0.7);
  pen.quadraticCurveTo(0.58, -0.82, 0.66, -0.5);
  pen.bezierCurveTo(0.78, 0.1, 0.28, 0.5, 0, 0.95);
  pen.fill();
  // Two folds run up it.
  pen.strokeStyle = inkOf(mixRgb(base, black, 0.15), 0.4);
  pen.lineWidth = 0.05;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(0, 0.7);
    pen.quadraticCurveTo(side * 0.3, 0.1, side * 0.2, -0.6);
    pen.stroke();
  }
};

/** One jasmine flower seen from above, in a box 2 × 2. */
const jasmine = (pen: Pen, shade: Rgb, body: Rgb, heart: Rgb) => {
  for (let petal = 0; petal < 5; petal++) {
    pen.save();
    pen.rotate((petal / 5) * round);
    const light = pen.createLinearGradient(0, -0.1, 0, -0.95);
    light.addColorStop(0, inkOf(mixRgb(body, shade, 0.6)));
    light.addColorStop(0.5, inkOf(body));
    pen.fillStyle = light;
    pen.strokeStyle = inkOf(shade, 0.95);
    pen.lineWidth = 0.035;
    pen.beginPath();
    pen.moveTo(0, -0.05);
    pen.bezierCurveTo(-0.42, -0.3, -0.36, -0.75, 0.02, -0.95);
    pen.bezierCurveTo(0.4, -0.7, 0.34, -0.3, 0, -0.05);
    pen.fill();
    pen.stroke();
    pen.restore();
  }
  pen.fillStyle = inkOf(heart);
  pen.beginPath();
  pen.ellipse(0, 0, 0.11, 0.11, 0, 0, round);
  pen.fill();
};

/** A jasmine petal: nearly white, whichever of the text and the page is light. */
const jasmineBody = ({ dark, text, ground }: BackgroundPalette, shade: Rgb) =>
  dark ? mixRgb(text, shade, 0.12) : mixRgb(ground, shade, 0.16);

/** Draws the petal drift. */
export const createPetalDrift = (canvas: HTMLCanvasElement) => {
  /** Two marigold petals and a jasmine flower, ready to stamp. */
  let stamps: HTMLCanvasElement[] = [];
  const stamp = (pixels: number, paint: (pen: Pen) => void) =>
    pictureOf(2, 2, pixels / 2, (pen) => {
      pen.translate(1, 1);
      paint(pen);
    });
  const prepare = ({ settings, palette, ratio }: BackgroundScene<PetalDriftLook>) => {
    const [tip = black, base = black, shade = black] = palette.colors;
    const pixels = Math.ceil(settings.size * 1.3 * ratio);
    const body = jasmineBody(palette, shade);
    stamps = [
      stamp(pixels, (pen) => marigold(pen, tip, base)),
      stamp(pixels, (pen) => marigold(pen, base, mixRgb(base, black, 0.25))),
      stamp(pixels, (pen) => jasmine(pen, shade, body, tip)),
    ];
  };
  return canvasPainter<PetalDriftLook>(canvas, {
    // Well into the fall, so the first frame is already full of petals.
    start: () => ({ time: 40 }),
    rest: 40,
    colors: ({ color, color2, jasmineColor }) => [color, color2, jasmineColor].map(tokenColor),
    // The lightest and darkest parts of a petal, and a jasmine flower's own colour.
    tints: (palette) => {
      const [tip = black, base = black, shade = black] = palette.colors;
      return [mixRgb(tip, white, 0.15), mixRgb(base, black, 0.25), jasmineBody(palette, shade)];
    },
    prepare,
    advance(seconds, { settings }, moment) {
      moment.time += seconds * (settings.speed - 1);
    },
    paint(pen, { settings: look, width, height, coarse, rtl }, time) {
      const count = Math.round(look.count / (coarse ? 2 : 1));
      for (let index = 0; index < count; index++) {
        const own = (salt: number) => scatter(index, salt);
        // The far ones are small, slow and faint, and drawn first.
        const near = count > 1 ? index / (count - 1) : 1;
        const size = look.size * (0.45 + 0.55 * near) * (0.85 + 0.3 * own(1));
        const tall = height + size * 2;
        const falls = (26 + 34 * near) * (0.85 + 0.3 * own(2));
        const y = ((own(3) * tall + falls * time) % tall) - size;
        const wide = width + size * 2;
        const blown = look.wind * falls * 0.8 * time * (rtl ? -1 : 1);
        const swing = Math.sin(time * (0.5 + 0.5 * own(4)) + own(5) * round);
        const x =
          ((((own(6) * wide + blown) % wide) + wide) % wide) -
          size +
          swing * look.sway * size * 1.8;
        const flower = look.petals === "jasmine" || (look.petals === "both" && index % 5 < 2);
        // Turning about its own length, a petal narrows to its edge and opens again.
        const flat = Math.cos(time * (0.5 + 0.7 * own(7)) + own(8) * round);
        const lean = own(9) * round + time * (own(10) - 0.5) * 1.1 + swing * look.sway * 0.5;
        pen.save();
        pen.globalAlpha = look.strength * (0.5 + 0.5 * near);
        pen.translate(x, y);
        pen.rotate(lean);
        pen.scale(
          flower ? 0.75 + 0.25 * flat : Math.sign(flat) * Math.max(0.22, Math.abs(flat)),
          1,
        );
        const picture = stamps[flower ? 2 : index % 3 ? 0 : 1];
        if (picture) pen.drawImage(picture, -size / 2, -size / 2, size, size);
        pen.restore();
      }
    },
  });
};
