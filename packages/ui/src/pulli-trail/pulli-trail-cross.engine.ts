// Two hairlines across the section that meet at the pointer, with its coordinates. On a button they
// part and close round it.
import { clamp, inkOf, smooth } from "../../lib/background/background";
import { colorAt, type Target, withPen } from "./pulli-trail.engine";

export const createCross = withPen((pen) => {
  let shown = 0;
  let closed = 0;
  let round: Target | undefined;

  return {
    holds: true,
    begin() {
      shown = 0;
      closed = 0;
      round = undefined;
    },
    frame(scene, seconds) {
      const { look, head, pointer, target, width, height, font, palette } = scene;
      const wants = pointer.inside ? 1 : 0;
      shown = clamp(shown + (wants ? seconds : -seconds) / 0.18, 0, 1);
      closed = clamp(closed + (target ? seconds : -seconds) / 0.24, 0, 1);
      if (target) {
        // From one button to the next the lines glide over.
        const near = round && closed > 0.05 ? 1 - Math.exp(-seconds * 16) : 1;
        const was = round ?? target;
        const go = (a: number, b: number) => a + (b - a) * near;
        round = {
          x: go(was.x, target.x),
          y: go(was.y, target.y),
          width: go(was.width, target.width),
          height: go(was.height, target.height),
          radius: target.radius,
        };
      }
      const settled =
        !target || !round
          ? closed === 0 || closed === 1
          : closed === 1 &&
            Math.abs(round.x - target.x) + Math.abs(round.width - target.width) < 0.2 &&
            Math.abs(round.y - target.y) + Math.abs(round.height - target.height) < 0.2;
      if (shown === 0) return false;

      const alpha = smooth(shown);
      const close = smooth(closed);
      const box = round ?? { ...head, width: 0, height: 0 };
      const pad = 8;
      const mix = (a: number, b: number) => a + (b - a) * close;
      // Sharp on whole pixels, whatever the line's width.
      const line = Math.max(1, look.size);
      const snap = (at: number) =>
        Math.round(at * scene.ratio - (line * scene.ratio) / 2) / scene.ratio + line / 2;
      const [x, y] = [head.x, head.y];
      const left = snap(mix(x, box.x - box.width / 2 - pad));
      const right = snap(mix(x, box.x + box.width / 2 + pad));
      const top = snap(mix(y, box.y - box.height / 2 - pad));
      const bottom = snap(mix(y, box.y + box.height / 2 + pad));
      // The lines leave room for the system pointer in the middle.
      const gap = 13 * (1 - close);
      pen.lineWidth = line;
      pen.globalAlpha = alpha;
      const stroke = (x1: number, y1: number, x2: number, y2: number) => {
        if (Math.abs(x1 - x2) + Math.abs(y1 - y2) < 0.5) return;
        pen.beginPath();
        pen.moveTo(x1, y1);
        pen.lineTo(x2, y2);
        pen.stroke();
      };
      pen.strokeStyle = inkOf(scene.color);
      const draw = 1 - (1 - alpha) ** 2;
      // Each hairline is two halves; closing, a half on each side becomes a side of the box.
      const [farLeft, farRight] = [x - x * draw, x + (width - x) * draw];
      const [farTop, farBottom] = [y - y * draw, y + (height - y) * draw];
      if (close < 1) {
        pen.globalAlpha = alpha * (1 - close * 0.75);
        const [rowAt, colAt] = [snap(y), snap(x)];
        stroke(mix(farLeft, left), rowAt, mix(x - gap, left), rowAt);
        stroke(mix(x + gap, right), rowAt, mix(farRight, right), rowAt);
        stroke(colAt, mix(farTop, top), colAt, mix(y - gap, top));
        stroke(colAt, mix(y + gap, bottom), colAt, mix(farBottom, bottom));
      }
      if (close > 0) {
        pen.globalAlpha = alpha * close;
        pen.strokeStyle = inkOf(colorAt(scene, close));
        // Four corners that close in on the button.
        const reach = Math.min(14, (right - left) / 3, (bottom - top) / 3) + 26 * (1 - close);
        for (const [cx, cy, sx, sy] of [
          [left, top, 1, 1],
          [right, top, -1, 1],
          [right, bottom, -1, -1],
          [left, bottom, 1, -1],
        ] as const) {
          pen.beginPath();
          pen.moveTo(cx + reach * sx, cy);
          pen.lineTo(cx, cy);
          pen.lineTo(cx, cy + reach * sy);
          pen.stroke();
        }
      }
      const words = `${Math.round(x)}, ${Math.round(y)}`;
      pen.font = `500 11px ${font}`;
      pen.textBaseline = "middle";
      const wide = Math.max(44, pen.measureText(words).width + 12);
      const flip = Math.max(right, x) + wide + 14 > width;
      const down = Math.max(bottom, y) + 32 > height;
      const labelX = flip ? Math.min(left, x) - wide - 10 : Math.max(right, x) + 10;
      const labelY = down ? Math.min(top, y) - 28 : Math.max(bottom, y) + 10;
      pen.globalAlpha = alpha;
      pen.fillStyle = inkOf(palette.text);
      pen.fillRect(labelX, labelY, wide, 18);
      pen.fillStyle = inkOf(palette.ground);
      pen.textAlign = "center";
      pen.fillText(words, labelX + wide / 2, labelY + 9.5);
      // At rest the lines stay where they are, drawn once: nothing asks for another frame.
      return !(settled && shown === wants);
    },
  };
});
