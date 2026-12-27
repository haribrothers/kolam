// Pulli dots dropped behind the pointer, with one kolam line looping round them. The line passes
// each dot on one side and the next on the other, and comes back the other way round, so it crosses
// itself between every two dots.
import { clamp, inkOf } from "../../lib/background/background";
import { every, type Spot, smoothLine, withPen } from "./pulli-trail.engine";

interface Dot extends Spot {
  turn: number;
  age: number;
}

const between = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export const createPulli = withPen((pen) => {
  let dots: Dot[] = [];
  const drops = every((spot, turn) => dots.push({ ...spot, turn, age: 0 }));

  return {
    begin(scene) {
      dots = [];
      drops.restart(scene);
    },
    frame(scene, seconds) {
      const { size, length } = scene.look;
      const gap = size * 2.7;
      for (const dot of dots) dot.age += seconds;
      drops.along(scene, gap);
      dots = dots.filter((dot) => dot.age < length);

      pen.lineCap = "round";
      pen.lineJoin = "round";
      pen.lineWidth = Math.max(1.25, size * 0.19);
      dots.forEach((dot, i) => {
        const [before, after] = [dots[i - 1], dots[i + 1]];
        // One dot alone has no line yet: two make the first loop.
        if (!before && !after) return;
        // The loop opens as its dot lands.
        const grown = 1 - (1 - clamp(dot.age / 0.16, 0, 1)) ** 3;
        const [along, across] = [
          { x: Math.cos(dot.turn), y: Math.sin(dot.turn) },
          { x: -Math.sin(dot.turn), y: Math.cos(dot.turn) },
        ];
        const at = (forward: number, aside: number): Spot => ({
          x: dot.x + (along.x * forward + across.x * aside) * gap,
          y: dot.y + (along.y * forward + across.y * aside) * gap,
        });
        pen.strokeStyle = inkOf(scene.color, clamp((1 - dot.age / length) * 1.6, 0, 1));
        pen.beginPath();
        for (const side of [1, -1]) {
          smoothLine(pen, [
            before ? between(before, dot) : at(-0.5 * grown, 0),
            at(0, side * 0.44 * grown),
            after ? between(dot, after) : at(0.5 * grown, 0),
          ]);
        }
        pen.stroke();
      });
      pen.fillStyle = inkOf(scene.color2);
      pen.beginPath();
      for (const dot of dots) {
        const grown = clamp(dot.age / 0.1, 0, 1);
        const left = clamp((1 - dot.age / length) * 2.2, 0, 1);
        const radius = size * 0.36 * (0.4 + 0.6 * grown) * left;
        pen.moveTo(dot.x + radius, dot.y);
        pen.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
      }
      pen.fill();
      return dots.length > 0;
    },
  };
});
