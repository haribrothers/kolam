// Draws the network on a 2D canvas. A dot's drift comes from the time alone; only the pointer's
// pull is kept from frame to frame.
import { canvasPainter, inkOf, type PainterMoment, scatter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { PulliNetworkLook } from "./styles";

const round = Math.PI * 2;
const black = [0, 0, 0] as const;
/** How far the pointer's pull reaches, in px, and how much of the way it brings a dot. */
const pullReach = 260;
const pullShare = 0.45;

interface Moment extends PainterMoment {
  /** Where the pull is, and how strong, 0 to 1. */
  x: number;
  y: number;
  pull: number;
}

/** Draws the pulli network. */
export const createPulliNetwork = (canvas: HTMLCanvasElement) =>
  canvasPainter<PulliNetworkLook, Moment>(canvas, {
    start: () => ({ time: 0, x: 0, y: 0, pull: 0 }),
    colors: ({ color, dotColor }) => [color, dotColor].map(tokenColor),
    advance(seconds, { settings, pointer }, moment) {
      // The clock runs at the drift's own pace.
      moment.time += seconds * (settings.speed - 1);
      const on = pointer.inside && settings.pointer === "gather";
      const ease = 1 - Math.exp(-seconds * 3);
      if (on) {
        // It starts where the pointer is, rather than sliding there from the last place.
        const jump = moment.pull < 0.02 ? 1 : ease;
        moment.x += (pointer.x - moment.x) * jump;
        moment.y += (pointer.y - moment.y) * jump;
      }
      moment.pull += ((on ? 1 : 0) - moment.pull) * ease;
    },
    paint(pen, { settings: look, palette, width, height, coarse, still }, time, moment) {
      const [line = black, dot = black] = palette.colors;
      const count = Math.round(look.count / (coarse ? 2 : 1));
      const pull = still ? 0 : moment.pull;
      // Dots start on a loose grid, so they cover the box evenly, and wander round their place.
      const cols = Math.max(1, Math.round(Math.sqrt((count * width) / Math.max(1, height))));
      const rows = Math.ceil(count / cols);
      const places = Array.from({ length: count }, (_, index): [number, number, number] => {
        const own = (salt: number) => scatter(index, salt);
        const step = Math.min(width / cols, height / rows);
        const row = Math.floor(index / cols);
        const across = Math.min(cols, count - row * cols);
        const wander = (salt: number) =>
          Math.sin((time * round) / (14 + 16 * own(salt)) + own(salt + 1) * round) * step * 0.45;
        const x = (((index % cols) + 0.2 + 0.6 * own(1)) / across) * width + wander(3);
        const y = ((row + 0.2 + 0.6 * own(2)) / rows) * height + wander(5);
        const [dx, dy] = [moment.x - x, moment.y - y];
        const near = Math.exp(-((dx * dx + dy * dy) / (pullReach * pullReach))) * pull * pullShare;
        return [x + dx * near, y + dy * near, 0.7 + 0.5 * own(7)];
      });

      pen.lineCap = "round";
      pen.strokeStyle = inkOf(line);
      for (const [index, [ax, ay]] of places.entries()) {
        for (let other = index + 1; other < count; other++) {
          const [bx, by] = places[other] ?? [0, 0];
          const [dx, dy] = [bx - ax, by - ay];
          const far = Math.hypot(dx, dy);
          if (far >= look.reach || far < 1) continue;
          const close = 1 - far / look.reach;
          // Two strokes bow apart round the space between the dots, as a sikku line does.
          const bow = (far * 0.5 * look.curve * (0.55 + 0.45 * close)) / far;
          const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
          pen.globalAlpha = look.strength * Math.min(1, close * 1.6);
          pen.lineWidth = look.lineWidth * (0.15 + 0.85 * close);
          pen.beginPath();
          pen.moveTo(ax, ay);
          pen.quadraticCurveTo(mx - dy * bow, my + dx * bow, bx, by);
          if (look.curve > 0) pen.quadraticCurveTo(mx + dy * bow, my - dx * bow, ax, ay);
          pen.stroke();
        }
      }
      pen.fillStyle = inkOf(dot);
      pen.globalAlpha = Math.min(1, look.strength * 1.25);
      for (const [x, y, size] of places) {
        pen.beginPath();
        pen.arc(x, y, look.dotSize * size, 0, round);
        pen.fill();
      }
    },
  });
