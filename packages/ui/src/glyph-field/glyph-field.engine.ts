// Draws the field on a 2D canvas. Glyphs with the same ink are drawn a row at a time, with spaces
// between them, so a frame is a few hundred calls rather than thousands.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  type PainterMoment,
  pictureOf,
  type Rgb,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { GlyphFieldLook } from "./styles";

const black: Rgb = [0, 0, 0];
/** From the lightest to the heaviest. */
const glyphs = "\u00b7.:-~+=*x%#";
/** Seconds between one spelling of the word and the next. */
const wordSeconds = 14;
/** A glitch comes at most this often, in seconds; it shifts once and shifts back. */
const glitchSeconds = 0.8;
/** How many strengths a glyph can have, and how many colours lie between two. */
const shades = 5;
const hues = 6;

interface Moment extends PainterMoment {
  /** Seconds that run the same at any speed, which glitches keep to. */
  real: number;
}

/** A glyph of the word: where it belongs, and where it drifts in from. */
interface WordGlyph {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  glyph: string;
  wait: number;
}

/** Draws the glyph field. */
export const createGlyphField = (canvas: HTMLCanvasElement) => {
  let family = "monospace";
  /** One glyph's width. A cell is two of them wide and as tall, so the field is square. */
  let advance = 8;
  let word: { pitch: number; glyphs: WordGlyph[]; box: number[] } | undefined;

  const spell = ({ settings: look, width, height, rtl }: BackgroundScene<GlyphFieldLook>) => {
    const letters = [...look.text].slice(0, 12).join("");
    if (!letters.trim()) return undefined;
    // As wide as fits, up to a third of the height. It is drawn small, and its pixels are the glyphs.
    const measure = canvas.getContext("2d");
    if (!measure) return undefined;
    measure.font = `700 100px ${family}`;
    const wide = measure.measureText(letters).width / 100;
    const tall = Math.min(height * 0.32, (width * 0.86) / wide);
    const pitch = Math.max(5, tall / 17);
    const [cols, rows] = [Math.ceil((tall * wide) / pitch), Math.ceil((tall * 1.15) / pitch)];
    let pixels: Uint8ClampedArray | undefined;
    pictureOf(cols, rows, 1, (pen) => {
      pen.font = `700 ${tall / pitch}px ${family}`;
      pen.textBaseline = "middle";
      pen.direction = rtl ? "rtl" : "ltr";
      pen.textAlign = "center";
      pen.fillText(letters, cols / 2, rows / 2);
      pixels = pen.getImageData(0, 0, cols, rows).data;
    });
    const left = (width - cols * pitch) / 2;
    const middle = { top: 0.2, center: 0.5, bottom: 0.8 }[look.textPlace] * height;
    const top = middle - (rows * pitch) / 2;
    const own: WordGlyph[] = [];
    for (let cell = 0; cell < cols * rows; cell++) {
      if ((pixels?.[cell * 4 + 3] ?? 0) < 110) continue;
      own.push({
        x: left + ((cell % cols) + 0.5) * pitch,
        y: top + (Math.floor(cell / cols) + 0.5) * pitch,
        fromX: scatter(cell, 1) * width,
        fromY: scatter(cell, 2) * height,
        glyph: glyphs[6 + Math.floor(scatter(cell, 3) * 5)] ?? "#",
        wait: scatter(cell, 4),
      });
    }
    return { pitch, glyphs: own, box: [left, top, left + cols * pitch, top + rows * pitch] };
  };

  return canvasPainter<GlyphFieldLook, Moment>(canvas, {
    start: () => ({ time: 0, real: 0 }),
    writes: true,
    // Half way through the word, when it is spelled.
    rest: wordSeconds / 2,
    colors: ({ color, color2, color3, textColor }) =>
      [color, color2, color3, textColor].map(tokenColor),
    tints: ({ colors: [, second = black], text }) => [mixRgb(second, text, 0.6)],
    prepare(scene) {
      family = getComputedStyle(canvas).fontFamily || "monospace";
      const pen = canvas.getContext("2d");
      if (pen) {
        pen.font = `${scene.settings.size}px ${family}`;
        advance = pen.measureText("0").width || scene.settings.size * 0.6;
      }
      word = spell(scene);
    },
    advance(seconds, { settings }, moment) {
      moment.time += seconds * (settings.speed - 1);
      if (settings.speed > 0) moment.real += seconds;
    },
    paint(pen, { settings: look, palette, width, height, still }, time, { real }) {
      const [quiet = black, second = black, third = black, accent = black] = palette.colors;
      const cell = advance * 2;
      const [cols, rows] = [Math.ceil(width / cell) + 1, Math.ceil(height / cell) + 1];
      const gathered = word
        ? smooth(((time % wordSeconds) - 2) / 2.4) * smooth((12.4 - (time % wordSeconds)) / 2.4)
        : 0;

      /** Every ink in use, and the glyphs it has in each row. */
      const inks = new Map<number, string[][]>();
      const put = (col: number, row: number, hue: number, strong: number, glyph: string) => {
        const shade = Math.min(shades, Math.round(strong * shades));
        if (shade < 1) return;
        const key = hue * 10 + shade;
        const own = inks.get(key) ?? [];
        inks.set(key, own);
        const line = own[row] ?? [];
        own[row] = line;
        while (line.length < col) line.push(" ");
        line.push(glyph);
      };
      /** A glyph of a cell, which changes to another every few seconds, each in its own time. */
      const glyphAt = (index: number, seconds: number, heavy: number) => {
        const turn = Math.floor(time / seconds + scatter(index, 1));
        const slip = Math.floor(scatter(index + turn * 31, 2) * 3) - 1;
        const at = Math.round(heavy * (glyphs.length - 1)) + slip;
        return glyphs[Math.min(glyphs.length - 1, Math.max(0, at))] ?? ".";
      };
      const glow = look.style === "neon" ? pen.createImageData(cols, rows) : undefined;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const index = row * 211 + col;
          // Slow hills of weight that wander over the field, from 0 to 1.
          const land =
            0.5 +
            0.27 * Math.sin(col * 0.15 + time * 0.23 + 2 * Math.sin(row * 0.1 - time * 0.13)) +
            0.23 * Math.sin(row * 0.21 - time * 0.19 + 1.7 * Math.sin(col * 0.07 + time * 0.1));
          let strong = 0.25 + 0.75 * land;
          let hue = 0;
          let glyph = "";
          if (look.style === "calm") {
            glyph = glyphAt(index, 5, land * 0.9);
          } else if (look.style === "terminal") {
            // Columns that fall, each at its own pace, with a long tail above the lowest glyph.
            const tail = 10 + 14 * scatter(col, 5);
            const fall =
              (time * (2.5 + 4 * scatter(col, 6)) + scatter(col, 7) * 90) % (rows * 0.8 + tail);
            const behind = fall - row;
            const on = behind >= 0 && behind < tail && scatter(col, 8) < 0.92;
            hue = on ? (behind < 1 ? 3 : 2) : 0;
            strong = on ? 1 - (0.85 * behind) / tail : 0.16;
            glyph = on
              ? glyphAt(index, 1.2, 0.3 + 0.7 * scatter(index, 9))
              : glyphAt(index, 6, 0.2);
          } else if (look.style === "gradient") {
            const run = 0.5 + 0.5 * Math.sin(col * 0.055 + row * 0.05 - time * 0.35 + land * 2);
            hue = 10 + Math.round(run * hues);
            strong = 0.15 + 0.85 * land;
            glyph = glyphAt(index, 4, land);
          } else {
            // Patches light up and go out over some seconds, with their own light round them.
            const lit = smooth((land - 0.55) / 0.22);
            const other = Math.sin(col * 0.06 - row * 0.045 + time * 0.08) > 0;
            hue = lit > 0.25 ? (other ? 4 : 2) : 0;
            strong = lit > 0.25 ? 0.4 + 0.6 * lit : 0.2;
            glyph = glyphAt(index, 4, 0.25 + 0.75 * lit);
            const at = index - row * 211 + row * cols;
            const [red, green, blue] = other ? third : second;
            glow?.data.set([red, green, blue, 70 * lit * look.strength], at * 4);
          }
          if (word && gathered > 0) {
            // The field makes room for the word.
            const [left = 0, top = 0, right = 0, foot = 0] = word.box;
            const [x, y] = [(col + 0.5) * cell, (row + 0.5) * cell];
            const off = Math.max(left - x, x - right, top - y, y - foot);
            strong *= 1 - 0.9 * gathered * smooth(1.2 - off / (cell * 5));
          }
          put(col, row, hue, strong, glyph);
        }
      }

      if (glow) {
        // One pixel a cell, stretched over the box, is a soft light.
        const light = pictureOf(cols, rows, 1, (small) => small.putImageData(glow, 0, 0));
        pen.drawImage(light, 0, 0, cols * cell, rows * cell);
      }
      // A glitch shifts a band or two for part of its turn, and not on every turn.
      const turn = Math.floor(real / glitchSeconds);
      const shaken =
        look.effect === "glitch" &&
        !still &&
        real % glitchSeconds < 0.22 &&
        scatter(turn, 11) < 0.75;
      const shift = (row: number) => {
        if (!shaken) return 0;
        const near = [12, 14].some((salt) => {
          const from = Math.floor(scatter(turn, salt) * rows);
          return row >= from && row < from + 2 + Math.floor(scatter(turn, salt + 1) * 3);
        });
        return near
          ? (scatter(turn, 16) < 0.5 ? -1 : 1) * cell * (1 + Math.floor(scatter(turn, 17) * 4))
          : 0;
      };
      pen.font = `${look.size}px ${family}`;
      pen.textBaseline = "middle";
      pen.textAlign = "left";
      pen.direction = "ltr";
      for (const [key, lines] of inks) {
        const hue = Math.floor(key / 10);
        const ink =
          hue >= 10
            ? mixRgb(second, third, (hue - 10) / hues)
            : ([quiet, quiet, second, mixRgb(second, palette.text, 0.6), third][hue] ?? quiet);
        pen.fillStyle = inkOf(ink);
        pen.globalAlpha = (look.strength * (key % 10)) / shades;
        for (const [row, line] of lines.entries())
          if (line) pen.fillText(line.join(" "), shift(row), (row + 0.5) * cell);
      }

      if (!word || gathered <= 0) return;
      pen.textAlign = "center";
      pen.fillStyle = inkOf(accent);
      pen.font = `700 ${word.pitch * 1.35}px ${family}`;
      for (const { x, y, fromX, fromY, glyph, wait } of word.glyphs) {
        const here = smooth(gathered * 1.5 - wait * 0.5);
        if (here <= 0) continue;
        pen.globalAlpha = Math.min(1, look.strength * 1.25) * Math.min(1, here * 1.4);
        pen.fillText(glyph, fromX + (x - fromX) * here, fromY + (y - fromY) * here);
      }
    },
  });
};
