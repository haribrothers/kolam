// One thin elastic line. It is thickest at the pointer, swings past where it was pulled and runs
// back into the pointer when that rests.
import { clamp, inkOf } from "../../lib/background/background";
import { colorAt, makeChain, type Spot, withPen } from "./pulli-trail.engine";

const count = 30;

export const createThread = withPen((pen) => {
  const chain = makeChain(count);
  return {
    begin: ({ head }) => chain.gather(head),
    frame(scene, seconds) {
      const { look, head } = scene;
      chain.trail(head, seconds, look.length * 0.68, 0.56);
      const reach = chain.reach();
      const { points } = chain;
      const calm = points.every((point) => Math.hypot(point.vx, point.vy) < 6);
      // At rest nothing is left of it, not even a speck at the pointer.
      if (calm && reach < 2) return false;
      pen.lineCap = "round";
      pen.globalAlpha = clamp(reach / 24, 0, 1);
      let from: Spot = head;
      for (let i = 0; i < count - 1; i++) {
        const [a, b] = [points[i] as Spot, points[i + 1] as Spot];
        const to = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const at = i / (count - 1);
        pen.strokeStyle = inkOf(colorAt(scene, at));
        pen.lineWidth = look.size * (1.2 - 0.8 * at);
        pen.beginPath();
        pen.moveTo(from.x, from.y);
        pen.quadraticCurveTo(a.x, a.y, to.x, to.y);
        pen.stroke();
        from = to;
      }
      return true;
    },
  };
});
