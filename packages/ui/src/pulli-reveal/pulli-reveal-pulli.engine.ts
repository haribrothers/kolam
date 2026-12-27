// The image printed in pulli dots, in one ink or four. A dot under the pointer swells and turns to
// photo as it grows, until it joins the ones beside it.
import { clamp, inkOf, type Rgb, smooth } from "../../lib/background/background";
import {
  type CreateReveal,
  type Field,
  lightness,
  makeField,
  printsLight,
  type RevealScene,
  sheetOf,
  tones,
} from "./pulli-reveal.engine";

/** A dot this many cells across its radius covers the gaps to the ones beside it. */
const joined = 0.76;
/** The steps of ink a dot goes through as it turns to photo. */
const fades = 8;

/** The middle of every dot of a screen turned by `degrees`, over the whole box and a little more. */
const screenOf = (width: number, height: number, cell: number, degrees: number) => {
  const turn = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const reach = Math.ceil(Math.hypot(width, height) / 2 / cell) + 1;
  const [xs, ys]: [number[], number[]] = [[], []];
  for (let row = -reach; row <= reach; row++)
    for (let col = -reach; col <= reach; col++) {
      const x = width / 2 + (col * cos - row * sin) * cell;
      const y = height / 2 + (col * sin + row * cos) * cell;
      if (x < -cell || y < -cell || x > width + cell || y > height + cell) continue;
      xs.push(x);
      ys.push(y);
    }
  return { x: Float32Array.from(xs), y: Float32Array.from(ys) };
};

/** The radius of a dot that covers a share of its cell. */
const dotRadius = (share: number, cell: number) =>
  share < 0.035 ? 0 : cell * Math.min(0.7, 0.6 * Math.sqrt(share) + 0.1 * share);

const addDot = (path: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, Math.PI * 2);
};

/** The whole print in four inks on its paper. It is always on the light colour, as a print is. */
const printFour = (scene: RevealScene): HTMLCanvasElement => {
  const { width, height, ratio, look, palette, first } = scene;
  const { canvas, pen } = sheetOf(width * ratio, height * ratio);
  const [ink, paper, cyan, magenta, yellow] = palette.colors as Rgb[];
  const byLight = [ink, paper].sort((a, b) => lightness(a as Rgb) - lightness(b as Rgb));
  const [dark, light] = byLight as [Rgb, Rgb];
  const { cell } = look;
  const picture = tones(first, (width / cell) * 1.5, (height / cell) * 1.5);
  pen.scale(ratio, ratio);
  pen.fillStyle = inkOf(light);
  pen.fillRect(0, 0, width, height);
  pen.globalCompositeOperation = "multiply";
  // Each ink's screen is turned its own way, so the four make rosettes instead of stripes.
  for (const [color, turn, part] of [
    [yellow, -45, 2],
    [cyan, -30, 0],
    [magenta, 30, 1],
    [dark, 0, 3],
  ] as const) {
    const { x, y } = screenOf(width, height, cell, look.angle + turn);
    pen.fillStyle = inkOf(color as Rgb);
    pen.beginPath();
    for (let i = 0; i < x.length; i++) {
      const [px, py] = [x[i] ?? 0, y[i] ?? 0];
      const col = clamp(Math.floor((px / width) * picture.width), 0, picture.width - 1);
      const row = clamp(Math.floor((py / height) * picture.height), 0, picture.height - 1);
      const at = (row * picture.width + col) * 4;
      const inks = [0, 1, 2].map((one) => 1 - (picture.data[at + one] ?? 0) / 255);
      const grey = Math.min(...inks);
      const tone = 1 - (picture.light[row * picture.width + col] ?? 0);
      // Black draws the picture, and what is left of each colour is put on stronger than it is.
      const share =
        part === 3
          ? (look.invert ? 1 - tone : tone) ** 1.7 * 0.8
          : clamp(((inks[part] ?? 0) - grey) * 2.4 + tone * 0.22, 0, 1);
      const radius = dotRadius(share, cell);
      if (radius > 0) addDot(pen, px, py, radius);
    }
    pen.fill();
  }
  return canvas;
};

export const createPulli: CreateReveal = (pen) => {
  let field: Field = makeField(new Float32Array(), new Float32Array());
  let radii = new Float32Array();
  let print: HTMLCanvasElement | undefined;
  let fresh = true;

  /** Draws the part of the print inside a box, in CSS pixels. */
  const paint = (scene: RevealScene, x: number, y: number, w: number, h: number) => {
    const { look, ratio, palette } = scene;
    const { cell } = look;
    const [ink = [0, 0, 0], paper = [255, 255, 255]] = palette.colors as Rgb[];
    pen.setTransform(1, 0, 0, 1, 0, 0);
    const [left, top] = [Math.floor(x * ratio), Math.floor(y * ratio)];
    const [wide, high] = [Math.ceil(w * ratio) + 1, Math.ceil(h * ratio) + 1];
    pen.save();
    pen.beginPath();
    pen.rect(left, top, wide, high);
    pen.clip();
    pen.clearRect(left, top, wide, high);
    if (print) pen.drawImage(print, 0, 0);
    else {
      pen.fillStyle = inkOf(paper as Rgb);
      pen.fillRect(left, top, wide, high);
    }
    pen.scale(ratio, ratio);
    const groups: [number, number, number][][] = Array.from({ length: fades + 1 }, () => []);
    pen.beginPath();
    for (let i = 0; i < field.size; i++) {
      const [px, py] = [field.x[i] ?? 0, field.y[i] ?? 0];
      if (px < x - cell || py < y - cell || px > x + w + cell || py > y + h + cell) continue;
      const share = field.shown[i] ?? 0;
      const from = print ? 0 : (radii[i] ?? 0);
      const radius = from + (cell * joined - from) * smooth(share);
      if (share > 0) addDot(pen, px, py, radius);
      // The ink goes while the dot is still small, so what joins is all photo.
      const left = 1 - smooth(share * 1.8);
      if (!print && left > 0 && radius > 0.2)
        groups[Math.ceil(left * fades)]?.push([px, py, radius]);
    }
    pen.globalCompositeOperation = "destination-out";
    pen.fill();
    pen.globalCompositeOperation = "source-over";
    groups.forEach((dots, step) => {
      if (dots.length === 0) return;
      pen.fillStyle = inkOf(ink as Rgb, step / fades);
      pen.beginPath();
      for (const [dx, dy, radius] of dots) addDot(pen, dx, dy, radius);
      pen.fill();
    });
    pen.restore();
  };

  return {
    prepare(scene) {
      const { width, height, look, first } = scene;
      const { x, y } = screenOf(width, height, look.cell, look.angle);
      field = makeField(x, y);
      fresh = true;
      print = look.mode === "four-ink" ? printFour(scene) : undefined;
      if (print) return;
      const picture = tones(first, (width / look.cell) * 1.5, (height / look.cell) * 1.5);
      const light = printsLight(scene);
      radii = x.map((px, i) => {
        const col = clamp(Math.floor((px / width) * picture.width), 0, picture.width - 1);
        const row = clamp(
          Math.floor(((y[i] ?? 0) / height) * picture.height),
          0,
          picture.height - 1,
        );
        const tone = picture.light[row * picture.width + col] ?? 0;
        return dotRadius(light ? tone : 1 - tone, look.cell);
      });
    },
    draw(scene, seconds) {
      const { box, moving } = field.advance(scene, seconds);
      if (fresh) {
        fresh = false;
        paint(scene, 0, 0, scene.width, scene.height);
      } else if (box) {
        const edge = scene.look.cell;
        const [x, y] = [Math.max(0, box.left - edge), Math.max(0, box.top - edge)];
        const right = Math.min(scene.width, box.right + edge);
        const bottom = Math.min(scene.height, box.bottom + edge);
        if (right > x && bottom > y) paint(scene, x, y, right - x, bottom - y);
      }
      return moving;
    },
  };
};
