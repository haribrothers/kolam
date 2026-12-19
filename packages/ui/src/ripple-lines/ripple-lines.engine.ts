// Draws the lines on a 2D canvas, each worked out from the time alone.
import { canvasPainter, inkOf, mixRgb, type Rgb, scatter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { RippleLinesLook } from "./styles";

const round = Math.PI * 2;
const black: Rgb = [0, 0, 0];
/** Seconds until every wave is back where it started. */
const lapSeconds = 60;
/** The px between two points of a line. */
const step = 10;

/** Draws the ripple lines. */
export const createRippleLines = (canvas: HTMLCanvasElement) =>
  canvasPainter<RippleLinesLook>(canvas, {
    start: () => ({ time: 0 }),
    rest: 7,
    colors: ({ color, color2 }) => [color, color2].map(tokenColor),
    period: ({ speed }) => (speed > 0 ? lapSeconds / speed : undefined),
    advance(seconds, { settings }, moment) {
      moment.time += seconds * (settings.speed - 1);
    },
    paint(pen, { settings: look, palette, width, height }, time) {
      const [first = black, last = black] = palette.colors;
      const down = look.direction === "vertical";
      const [long, deep] = down ? [height, width] : [width, height];
      if (down) {
        pen.translate(width, 0);
        pen.rotate(Math.PI / 2);
      }
      // Whole turns each lap, so the laps join.
      const turn = (laps: number) => (time / lapSeconds) * laps * round;
      const count = Math.round(look.lines);
      const gap = deep / count;
      pen.lineJoin = "round";
      pen.lineWidth = look.lineWidth;
      for (let line = 0; line < count; line++) {
        const own = (salt: number) => scatter(line, salt);
        const at = (line + 0.5) / count;
        pen.strokeStyle = inkOf(mixRgb(first, last, count > 1 ? line / (count - 1) : 0));
        pen.globalAlpha = look.strength * (look.mode === "float" ? 0.45 + 0.55 * own(5) : 1);
        pen.beginPath();
        for (let x = -step; x <= long + step; x += step) {
          let y = at * deep;
          if (look.mode === "swell") {
            // A broad swell runs along the lines and leans across them. It moves neighbours almost
            // alike, so they crowd on one side of a crest and part on the other.
            const lean = at * 5;
            const body =
              Math.sin((x / 760) * round + lean - turn(5)) +
              0.55 * Math.sin((x / 430) * round - lean * 0.7 + turn(7)) +
              0.3 * Math.sin((x / 250) * round + lean * 1.7 - turn(11));
            const room = 0.5 + 0.5 * Math.sin((x / 1500) * round - at * 2 + turn(3));
            y += body * room * look.height * Math.min(deep * 0.085, gap * 8);
          } else {
            // Each has a wave, a tilt and a drift of its own.
            const wave = Math.sin(
              (x / (500 + 700 * own(1))) * round + own(2) * round + turn(own(3) < 0.5 ? 4 : -3),
            );
            const small = Math.sin((x / (260 + 200 * own(6))) * round + own(7) * round + turn(6));
            const tilt = (x / long - 0.5) * (own(4) - 0.5);
            const drift = Math.sin(turn(1 + Math.floor(own(8) * 3)) + own(9) * round);
            y += (wave * 0.16 + small * 0.04 + tilt * 0.5 + drift * 0.08) * look.height * deep;
          }
          if (x < 0) pen.moveTo(x, y);
          else pen.lineTo(x, y);
        }
        pen.stroke();
      }
    },
  });
