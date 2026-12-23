// Springy ribbons that turn over as they follow, showing one colour on their face and the other on
// their back.
import { clamp, inkOf, mixRgb, scatter } from "../../lib/background/background";
import { makeChain, type Spot, withPen } from "./pulli-trail.engine";

const count = 34;

/** Two more points between every two, on a smooth curve, so the shading has no steps in it. */
const finer = (points: readonly Spot[]): Spot[] =>
  points.flatMap((b, i) => {
    const c = points[i + 1];
    if (!c) return [b];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    return [0, 1 / 3, 2 / 3].map((t) => {
      const on = (from: number, near: number, next: number, to: number) =>
        near +
        0.5 *
          t *
          (next -
            from +
            t * (2 * from - 5 * near + 4 * next - to + t * (3 * (near - next) + to - from)));
      return { x: on(a.x, b.x, c.x, d.x), y: on(a.y, b.y, c.y, d.y) };
    });
  });

export const createRibbon = withPen((pen) => {
  let ribbons: ReturnType<typeof makeChain>[] = [];
  let time = 0;

  return {
    prepare({ look, head }) {
      if (ribbons.length === look.ribbons) return;
      ribbons = Array.from({ length: look.ribbons }, () => makeChain(count));
      for (const ribbon of ribbons) ribbon.gather(head);
    },
    begin({ head }) {
      for (const ribbon of ribbons) ribbon.gather(head);
    },
    frame(scene, seconds) {
      const { look, head, palette } = scene;
      time += seconds;
      let going = false;
      ribbons.forEach((ribbon, n) => {
        // Each is a little slacker than the last and hangs a little to its own side.
        const own = n - (ribbons.length - 1) / 2;
        const fast = Math.hypot(head.vx, head.vy);
        const aside = own * look.size * 1.05 * clamp(fast / 300, 0, 1);
        const turn = Math.atan2(head.vy, head.vx) + Math.PI / 2;
        const lead = { x: head.x + Math.cos(turn) * aside, y: head.y + Math.sin(turn) * aside };
        ribbon.trail(lead, seconds, look.length * (0.55 + 0.12 * n), 0.6);
        const reach = ribbon.reach();
        const calm = ribbon.points.every((point) => Math.hypot(point.vx, point.vy) < 6);
        if (!(calm && reach < 3)) going = true;
        if (reach < 3) return;
        const line = finer(ribbon.points);
        const last = line.length - 1;
        const edges = line.map((point, i): [Spot, Spot, number] => {
          const a = line[i - 1] ?? point;
          const b = line[i + 1] ?? point;
          const across = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
          const at = i / last;
          // How far it has turned over here: 1 is its face, 0 its edge and -1 its back.
          const face = Math.cos(at * 7.5 - time * 2.6 + n * 2.1 + scatter(n, 1) * 6);
          const taper = Math.sin(Math.PI * clamp(at * 0.94 + 0.03, 0, 1)) ** 0.6;
          const half =
            (look.size / 2) * taper * Math.min(1, reach / 90) * (0.16 + 0.84 * Math.abs(face));
          const [dx, dy] = [Math.cos(across) * half, Math.sin(across) * half];
          return [{ x: point.x + dx, y: point.y + dy }, { x: point.x - dx, y: point.y - dy }, face];
        });
        for (let i = 0; i < last; i++) {
          const [a, b, face] = edges[i] as [Spot, Spot, number];
          const [c, d, next] = edges[i + 1] as [Spot, Spot, number];
          const side = (face + next) / 2;
          const base = side > 0 ? scene.color : scene.color2;
          // Lighter where it faces up and darker near its edge, so it reads as cloth.
          const lit = Math.abs(side);
          const shade = mixRgb(
            base,
            lit > 0.6 === palette.dark ? palette.text : palette.ground,
            lit > 0.6 ? (lit - 0.6) * 0.75 : (0.6 - lit) * 0.6,
          );
          pen.fillStyle = inkOf(shade);
          pen.strokeStyle = pen.fillStyle;
          pen.lineWidth = 0.7;
          pen.beginPath();
          pen.moveTo(a.x, a.y);
          pen.lineTo(c.x, c.y);
          pen.lineTo(d.x, d.y);
          pen.lineTo(b.x, b.y);
          pen.closePath();
          pen.fill();
          // Covers the hairline between two pieces.
          pen.stroke();
        }
      });
      return going;
    },
  };
});
