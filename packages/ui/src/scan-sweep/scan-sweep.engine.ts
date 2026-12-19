// Draws the scan on a 2D canvas. Where the arm is comes from the time alone, and so does how long
// ago it passed each point, so every turn is the same.
import { canvasPainter, inkOf, smooth } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { ScanSweepLook } from "./styles";

/** Seconds for one sweep at speed 1, and for a ping to fade. */
const sweepSeconds = 4;
const pingSeconds = 1.6;
const round = Math.PI * 2;

const black = [0, 0, 0] as const;

/** Draws the scan sweep. */
export const createScanSweep = (canvas: HTMLCanvasElement) =>
  canvasPainter<ScanSweepLook>(canvas, {
    start: () => ({ time: 0 }),
    // Part of the way round, with a few points just found.
    rest: ({ speed }) => 2.9 / (speed || 1),
    colors: ({ color, pointColor }) => [color, pointColor].map(tokenColor),
    period: ({ speed }) => (speed > 0 ? sweepSeconds / speed : undefined),
    paint(pen, { settings: look, palette, width, height, rtl }, time) {
      const [arm = black, spot = black] = palette.colors;
      const lasts = sweepSeconds / (look.speed || 1);
      const turn = (look.speed > 0 ? time / lasts : 0.72) % 1;
      const strength = look.strength;
      const [cx, cy] = [width / 2, height / 2];
      const reach = (Math.min(width, height) / 2) * look.size;
      pen.lineWidth = 1;

      if (look.style === "round") {
        pen.strokeStyle = inkOf(arm, 0.6 * strength);
        for (let ring = 1; ring <= look.rings; ring++) {
          pen.globalAlpha = 1 - 0.5 * (ring / look.rings);
          pen.beginPath();
          pen.arc(cx, cy, (reach * ring) / look.rings, 0, round);
          pen.stroke();
        }
        pen.globalAlpha = 0.5;
        pen.beginPath();
        for (let spoke = 0; spoke < (look.rings ? 12 : 0); spoke++) {
          const angle = (spoke / 12) * round;
          const from = spoke % 3 ? 0.94 : 0;
          pen.moveTo(cx + Math.cos(angle) * reach * from, cy + Math.sin(angle) * reach * from);
          pen.lineTo(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach);
        }
        pen.stroke();
        pen.globalAlpha = 1;
        // The light behind the arm: full at the arm, gone a trail's length back.
        const angle = turn * round - Math.PI / 2;
        const light = pen.createConicGradient(angle, cx, cy);
        light.addColorStop(0, inkOf(arm, 0));
        light.addColorStop(1 - look.trail * 0.98, inkOf(arm, 0));
        light.addColorStop(1 - look.trail * 0.35, inkOf(arm, 0.16 * strength));
        light.addColorStop(1, inkOf(arm, 0.55 * strength));
        pen.fillStyle = light;
        pen.beginPath();
        pen.arc(cx, cy, reach, 0, round);
        pen.fill();
        const [x, y] = [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach];
        const line = pen.createLinearGradient(cx, cy, x, y);
        line.addColorStop(0, inkOf(arm, strength));
        line.addColorStop(1, inkOf(arm, 0.35 * strength));
        pen.strokeStyle = line;
        pen.lineWidth = 2;
        pen.beginPath();
        pen.moveTo(cx, cy);
        pen.lineTo(x, y);
        pen.stroke();
        pen.fillStyle = inkOf(arm, strength);
        pen.beginPath();
        pen.arc(cx, cy, 3.5, 0, round);
        pen.fill();
      } else {
        // The beam crosses past both edges, so it never jumps back in sight.
        const trail = width * look.trail;
        const across = turn * (width + trail + 40) - 20;
        const at = (x: number) => (rtl ? width - x : x);
        pen.strokeStyle = inkOf(arm, 0.4 * strength);
        for (let row = 1; row <= look.rings; row++) {
          const y = Math.round((height * row) / (look.rings + 1)) + 0.5;
          pen.beginPath();
          pen.moveTo(0, y);
          pen.lineTo(width, y);
          pen.stroke();
        }
        const light = pen.createLinearGradient(at(across), 0, at(across - trail), 0);
        light.addColorStop(0, inkOf(arm, 0.5 * strength));
        light.addColorStop(0.35, inkOf(arm, 0.2 * strength));
        light.addColorStop(1, inkOf(arm, 0));
        pen.fillStyle = light;
        pen.fillRect(rtl ? at(across) : across - trail, 0, trail, height);
        pen.fillStyle = inkOf(arm, strength);
        pen.fillRect(at(across) - 1, 0, 2, height);
      }

      // A point is faint until the light finds it, then pings and fades back.
      for (const { x, y } of look.points) {
        const [px, py] = [(width * x) / 100, (height * y) / 100];
        const angle = Math.atan2(py - cy, px - cx) + Math.PI / 2;
        const passed =
          look.style === "round"
            ? (angle / round + 1) % 1
            : ((rtl ? width - px : px) + 20) / (width * (1 + look.trail) + 40);
        const since = ((turn - passed + 1) % 1) * lasts;
        // Before the first pass nothing has been found yet.
        // Nor is a point the arm is too short to reach.
        const missed = look.style === "round" && Math.hypot(px - cx, py - cy) > reach;
        const age = missed || time - since < -0.001 ? pingSeconds : Math.min(since, pingSeconds);
        const left = 1 - age / pingSeconds;
        pen.fillStyle = inkOf(spot, 1);
        pen.globalAlpha = strength * (0.5 + 0.5 * left * smooth(since / 0.12));
        pen.beginPath();
        pen.arc(px, py, look.pointSize * (1 + 0.35 * left), 0, round);
        pen.fill();
        if (left <= 0) continue;
        pen.strokeStyle = inkOf(spot, 1);
        pen.lineWidth = 1.5;
        pen.globalAlpha = strength * 0.9 * left ** 1.5 * smooth(since / 0.12);
        pen.beginPath();
        pen.arc(px, py, look.pointSize + 5 + (1 - left) * look.pointSize * 9, 0, round);
        pen.stroke();
        pen.globalAlpha *= 0.3;
        pen.beginPath();
        pen.arc(px, py, (look.pointSize + 5 + (1 - left) * look.pointSize * 9) * 0.6, 0, round);
        pen.fill();
      }
    },
  });
