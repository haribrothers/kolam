// Draws the rain on a 2D canvas. Drop number n lands at the nth beat, a little early or late, at a
// place of its own, so the time alone says which rings show. Only clicks are remembered.
import {
  canvasPainter,
  inkOf,
  type PainterMoment,
  scatter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { RainRipplesLook } from "./styles";

const round = Math.PI * 2;
const black = [0, 0, 0] as const;
/** Seconds a drop's rings last, and the seconds it is seen falling before it lands. */
const lasts = 3;
const falls = 0.22;
/** The most clicks whose rings show at once. */
const mostClicks = 12;

interface Moment extends PainterMoment {
  clicks: { x: number; y: number; at: number }[];
}

/** Draws the rain ripples. */
export const createRainRipples = (canvas: HTMLCanvasElement) =>
  canvasPainter<RainRipplesLook, Moment>(canvas, {
    start: () => ({ time: lasts, clicks: [] }),
    rest: 12.3,
    colors: ({ color, lightColor }) => [color, lightColor].map(tokenColor),
    advance(seconds, { settings }, moment) {
      moment.time += seconds * (settings.speed - 1);
      moment.clicks = moment.clicks.filter(({ at }) => moment.time - at < lasts);
    },
    press(x, y, { still }, moment) {
      if (!still) moment.clicks = [...moment.clicks, { x, y, at: moment.time }].slice(-mostClicks);
    },
    paint(pen, { settings: look, palette, width, height, coarse, still }, time, moment) {
      const [line = black, light = black] = palette.colors;
      const flat = Math.sqrt(1 - look.tilt ** 2);

      /** One drop's rings, \`age\` seconds after it landed. */
      const rings = (x: number, y: number, age: number, size: number) => {
        pen.save();
        pen.translate(x, y);
        pen.scale(1, flat);
        for (let ring = 0; ring < look.rings; ring++) {
          // Each ring sets off a moment after the one before, and goes less far.
          const own = (age - ring * 0.24) / (lasts - ring * 0.24);
          if (own <= 0 || own >= 1) continue;
          const radius = (look.spread / 2) * size * (1 - 0.16 * ring) * (1 - (1 - own) ** 2.2);
          const left = (1 - own) ** 1.15 * smooth(own / 0.08) * look.strength;
          pen.lineWidth = look.lineWidth * (0.6 + 0.7 * (1 - own));
          pen.globalAlpha = left * 0.9;
          pen.strokeStyle = inkOf(line);
          pen.beginPath();
          pen.arc(0, 0, radius, 0, round);
          pen.stroke();
          // The far side of the swell catches the light, the near side lies in shade.
          pen.strokeStyle = inkOf(light);
          pen.beginPath();
          pen.arc(0, 0, radius + look.lineWidth, Math.PI * 1.12, Math.PI * 1.88);
          pen.stroke();
          pen.globalAlpha = left * 0.1;
          pen.fillStyle = inkOf(line);
          pen.beginPath();
          pen.arc(0, 0, radius, 0, round);
          pen.fill();
        }
        pen.restore();
      };

      const beat = (coarse ? 2 : 1) / look.rate;
      const last = Math.ceil((time + falls) / beat) + 1;
      for (let drop = Math.max(0, Math.floor((time - lasts) / beat) - 1); drop <= last; drop++) {
        const lands = (drop + 0.8 * scatter(drop, 1)) * beat;
        const age = time - lands;
        const [x, y] = [scatter(drop, 2) * width, scatter(drop, 3) * height];
        const size = 0.55 + 0.45 * scatter(drop, 4);
        if (age >= 0 && age < lasts) rings(x, y, age, size);
        else if (!still && age < 0 && age > -falls && look.tilt > 0.2) {
          // It falls the last stretch, as a short bright line.
          const high = -age * 900 * look.tilt;
          const streak = pen.createLinearGradient(0, y - high - 26, 0, y - high);
          streak.addColorStop(0, inkOf(light, 0));
          streak.addColorStop(1, inkOf(light));
          pen.globalAlpha = 0.55 * look.strength * (1 + age / falls);
          pen.strokeStyle = streak;
          pen.lineWidth = Math.min(2, look.lineWidth);
          pen.beginPath();
          pen.moveTo(x, y - high - 26);
          pen.lineTo(x, y - high);
          pen.stroke();
        }
      }
      if (!still) for (const { x, y, at } of moment.clicks) rings(x, y, time - at, 1);
    },
  });
