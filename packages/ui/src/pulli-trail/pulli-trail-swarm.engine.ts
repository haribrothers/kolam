// Hundreds of specks that circle the pointer in eddies, and flow round a button it is on. When it
// rests they drift apart and go out.
import { clamp, inkOf, scatter } from "../../lib/background/background";
import { colorAt, type Target, withPen } from "./pulli-trail.engine";

const count = 420;
const shades = 6;

/** The nearest point on a rounded box's edge, and the way along it. */
const roundEdge = (target: Target, x: number, y: number, out: number) => {
  const [halfW, halfH] = [target.width / 2 + out, target.height / 2 + out];
  const corner = Math.min(target.radius + out, halfW, halfH);
  const [dx, dy] = [x - target.x, y - target.y];
  // The straight middle the round corners sit round.
  const cx = clamp(dx, -(halfW - corner), halfW - corner);
  const cy = clamp(dy, -(halfH - corner), halfH - corner);
  let [nx, ny] = [dx - cx, dy - cy];
  if (Math.hypot(nx, ny) < 0.01) {
    // Inside the middle: out by the nearest side.
    if (halfW - Math.abs(dx) < halfH - Math.abs(dy)) [nx, ny] = [Math.sign(dx) || 1, 0];
    else [nx, ny] = [0, Math.sign(dy) || 1];
  }
  const far = Math.hypot(nx, ny);
  [nx, ny] = [nx / far, ny / far];
  return { x: target.x + cx + nx * corner, y: target.y + cy + ny * corner, nx, ny };
};

export const createSwarm = withPen((pen) => {
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const vx = new Float32Array(count);
  const vy = new Float32Array(count);
  let shown = 0;
  let time = 0;

  return {
    begin({ head, look }) {
      shown = 0;
      for (let i = 0; i < count; i++) {
        const turn = scatter(i, 1) * Math.PI * 2;
        const far = scatter(i, 2) * look.size * 0.3;
        x[i] = head.x + Math.cos(turn) * far;
        y[i] = head.y + Math.sin(turn) * far;
        vx[i] = Math.cos(turn + 1.4) * 90;
        vy[i] = Math.sin(turn + 1.4) * 90;
      }
    },
    frame(scene, seconds) {
      const { look, head, pointer, target } = scene;
      time += seconds;
      // A button under the pointer is something to do, so the swarm keeps on for a while there.
      const patience = target ? 2.4 : 0.35;
      const stays = pointer.inside && pointer.rested < patience;
      shown = clamp(shown + (stays ? seconds / 0.2 : -seconds / look.length), 0, 1);
      const [stepX, stepY] = [head.x - head.px, head.y - head.py];
      const lines: number[][] = Array.from({ length: shades }, () => []);
      for (let i = 0; i < count; i++) {
        let [px, py, sx, sy] = [x[i] ?? 0, y[i] ?? 0, vx[i] ?? 0, vy[i] ?? 0];
        const own = scatter(i, 4);
        // Each is carried along by a part of the pointer's own step, so the flock keeps up with a
        // quick hand and still strings out behind it.
        if (stays && !target) {
          const carried = 0.3 + 0.6 * scatter(i, 7);
          px += stepX * carried;
          py += stepY * carried;
        }
        // Every speck has a place of its own on a wheel that turns round the pointer, the inner
        // ones faster, and is pulled to it gently, so the flock stays all round and still sways.
        const around = scatter(i, 1) * Math.PI * 2 + time * (1.1 + 1.6 * (1 - own));
        let [ax, ay] = [0, 0];
        let slow = Math.exp(-seconds * 5);
        if (target) {
          const way = scatter(i, 1) * Math.PI * 2 + time * (0.9 + 0.7 * own);
          const edge = roundEdge(
            target,
            target.x + Math.cos(way) * target.width,
            target.y + Math.sin(way) * target.height * 1.4,
            6 + own * 13 + Math.sin(time * 3 + i) * 2,
          );
          [ax, ay] = [(edge.x - px) * 130, (edge.y - py) * 130];
          slow = Math.exp(-seconds * 13);
        } else {
          // Slow eddies, the same for neighbours, so specks also move as a flock.
          const eddy =
            Math.sin(px * 0.021 + time * 1.3) + Math.cos(py * 0.024 - time * 1.1 + own * 1.2);
          const orbit = look.size * (0.14 + 0.72 * own ** 0.8) * (1 + 0.2 * Math.sin(time * 2 + i));
          const pull = stays ? 46 : 5;
          ax = (head.x + Math.cos(around) * orbit - px) * pull + Math.cos(eddy * 2.2 + own) * 260;
          ay = (head.y + Math.sin(around) * orbit - py) * pull + Math.sin(eddy * 2.2 + own) * 260;
        }
        sx = (sx + ax * seconds) * slow;
        sy = (sy + ay * seconds) * slow;
        px += sx * seconds;
        py += sy * seconds;
        [x[i], y[i], vx[i], vy[i]] = [px, py, sx, sy];
        // Each has its own moment to go out.
        if (shown < own * 0.9 && !stays) continue;
        const fast = Math.hypot(sx, sy);
        const shade = Math.min(
          shades - 1,
          Math.floor((own * 0.5 + clamp(fast / 420, 0, 0.5)) * shades),
        );
        lines[shade]?.push(px, py, px - sx * 0.018 - 0.01, py - sy * 0.018);
      }
      pen.lineCap = "round";
      lines.forEach((ends, shade) => {
        if (ends.length === 0) return;
        pen.strokeStyle = inkOf(colorAt(scene, shade / (shades - 1)), 0.9 * Math.min(1, shown * 2));
        pen.lineWidth = 1.3 + (shade % 3) * 0.55;
        pen.beginPath();
        for (let i = 0; i < ends.length; i += 4) {
          pen.moveTo(ends[i] ?? 0, ends[i + 1] ?? 0);
          pen.lineTo(ends[i + 2] ?? 0, ends[i + 3] ?? 0);
        }
        pen.stroke();
      });
      return shown > 0;
    },
  };
});
