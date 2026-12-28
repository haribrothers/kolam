// Every cell is held in its place by a spring and tied to the ones beside it. The pointer pushes
// them along, they crowd in front of it, and when it has passed they wobble back.
import {
  markSheet,
  springClock,
  springNet,
  springOf,
  springStep,
} from "../../lib/spring-net/spring-net";
import { apply } from "../../lib/tilted-plane/tilted-plane";
import { cellField, gridPainter, marksFragment, marksVertex } from "./interactive-grid.engine";

const spring = `${marksFragment()}
void main() {
  float px = 0.5 * (length(dFdx(vQ)) + length(dFdy(vQ)));
  float heat = vState.w, rest = uRest.x * vRim * vMore.y;
  if (uKind.x == 4.0) o = shineCube(cube(vQ, vState.xy, px, uInk.x, uCube.z), heat, heat * 0.5, vHue, rest);
  else {
    vec2 m = marked(vQ, vMore.x, px, uInk.x * (1.0 + heat));
    if (m.x + m.y <= 0.0) discard;
    o = shine(m, heat * vMore.y, heat * heat * 0.75, vHue, rest);
  }
}`;

/** What is kept for each cell: how far it has moved, its speed, and its light. */
const stride = 5;

export const createSpring = gridPainter(
  (gl, program) => {
    const marks = program(spring, marksVertex("length(a.xy) * 0.1"));
    const sheet = markSheet(gl);
    const clock = springClock();
    const cells = cellField(stride);
    let net = springNet(1, 1);
    let held: Float32Array | undefined;
    let last = [0, 0];
    return {
      paint({ scene, now, seconds, fresh, lattice, hand, heat, astray, open, ready }) {
        const { settings: look, still } = scene;
        const { columns, rows, places, state } = cells(scene, lattice, fresh);
        const count = columns * rows;
        if (state !== held) {
          // The cells that show have changed: the net takes over what each was doing.
          net = springNet(columns, rows);
          for (let i = 0; i < count; i++) {
            net.moved.set(state.subarray(i * stride, i * stride + 2), i * 2);
            net.speed.set(state.subarray(i * stride + 2, i * stride + 4), i * 2);
          }
          held = state;
        }
        const { moved, speed } = net;

        const wanders = now.near < 0.02;
        const reach = (0.13 * look.pointerSize) / lattice.cell;
        const force = springOf(look.returnTime, look.bounce);
        const tension = look.tension * 0.5;

        const run = (
          from: readonly number[],
          to: readonly number[],
          share: number,
          pace: number[],
          past = Math.max(seconds, springStep),
        ) => {
          const x = (from[0] ?? 0) + ((to[0] ?? 0) - (from[0] ?? 0)) * share;
          const y = (from[1] ?? 0) + ((to[1] ?? 0) - (from[1] ?? 0)) * share;
          const fast = Math.hypot(...pace);
          for (let i = 0; i < count; i++) {
            const [a, b] = [i * 2, i * 2 + 1];
            const dx = (places[i * 3] ?? 0) + (moved[a] ?? 0) - x;
            const dy = (places[i * 3 + 1] ?? 0) + (moved[b] ?? 0) - y;
            const square = (dx * dx + dy * dy) / (reach * reach);
            if (square < 5) {
              const near = Math.exp(-square) * Math.min(1.5, heat) * look.strength;
              const far = Math.sqrt(dx * dx + dy * dy) + 1e-3;
              // It takes along what it touches and clears a little room for itself.
              const grip = Math.min(1, near * 0.3) * Math.min(1, fast / 3);
              const push = near * 26 * Math.min(1, 0.35 + fast / 20) * springStep * reach;
              speed[a] =
                (speed[a] ?? 0) +
                ((pace[0] ?? 0) * 0.85 - (speed[a] ?? 0)) * grip +
                (dx / far) * push;
              speed[b] =
                (speed[b] ?? 0) +
                ((pace[1] ?? 0) * 0.85 - (speed[b] ?? 0)) * grip +
                (dy / far) * push;
            }
            for (const one of rings) {
              const ox = (places[i * 3] ?? 0) - one.at[0];
              const oy = (places[i * 3 + 1] ?? 0) - one.at[1];
              const far = Math.hypot(ox, oy) + 1e-3;
              const off = (far * lattice.cell - one.front) / 0.05;
              if (off * off > 6) continue;
              const kick = (Math.exp(-off * off) * one.strong * 1.5) / lattice.cell;
              speed[a] = (speed[a] ?? 0) + (ox / far) * kick * springStep * 8;
              speed[b] = (speed[b] ?? 0) + (oy / far) * kick * springStep * 8;
            }
          }
          net.step(force, tension);
          // Its light follows once a frame, however many steps that took.
          if (share < 1) return;
          const [up, down] = [1 - Math.exp(-27 * past), 1 - Math.exp(-1.33 * past)];
          for (let i = 0; i < count; i++) {
            const far = Math.hypot(moved[i * 2] ?? 0, moved[i * 2 + 1] ?? 0);
            const going = Math.hypot(speed[i * 2] ?? 0, speed[i * 2 + 1] ?? 0);
            // Those beside a pointer that stands still stay lit too.
            const [dx, dy] = [(places[i * 3] ?? 0) - x, (places[i * 3 + 1] ?? 0) - y];
            const near = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
            // A click's ring flares past that, so it shows among dots that are lit already.
            let light = Math.min(1, far * 0.85 + going * 0.035 + 0.6 * near * Math.min(1, heat));
            for (const { at, front, strong } of rings) {
              const gone = Math.hypot(
                (places[i * 3] ?? 0) - at[0],
                (places[i * 3 + 1] ?? 0) - at[1],
              );
              light = Math.max(
                light,
                1.7 * strong * Math.exp(-(((gone * lattice.cell - front) / 0.05) ** 2)),
              );
            }
            const old = state[i * stride + 4] ?? 0;
            state[i * stride + 4] = old + (light - old) * (light > old ? up : down);
          }
        };
        const rings = now.waves
          .map((one) => ({
            at: apply(lattice.to, [one.x, one.y]),
            front: one.age * 0.7,
            strong: Math.max(0, 1 - (one.age * 0.7) / look.clickReach),
          }))
          .filter(({ strong }) => strong > 0);

        const here = apply(lattice.to, hand);
        if (fresh) last = [...here];
        const limit = 3 / lattice.cell;
        const paceOf = (from: readonly number[], to: readonly number[], time: number) =>
          [0, 1].map((i) =>
            Math.max(
              -limit,
              Math.min(limit, ((to[i] ?? 0) - (from[i] ?? 0)) / Math.max(time, 0.004)),
            ),
          );
        if (still) {
          // A still frame holds the dots behind a light that has wandered through them.
          if (look.wander)
            for (let i = 60; i > 0; i--) {
              const [from, to] = [
                apply(lattice.to, astray(-i / 60)),
                apply(lattice.to, astray((1 - i) / 60)),
              ];
              for (const share of [0.5, 1]) run(from, to, share, paceOf(from, to, 1 / 60), 1 / 60);
            }
        } else {
          // The wandering light pushes as a slow hand would.
          const from =
            wanders &&
            Math.hypot(here[0] - (last[0] ?? 0), here[1] - (last[1] ?? 0)) * lattice.cell > 0.1
              ? here
              : last;
          const pace = paceOf(from, here, seconds);
          clock(seconds, (share) => run(from, here, share, pace));
        }
        last = [...here];

        sheet.room(count);
        const [midX, midY] = [0, 1].map(
          (i) => ((lattice.from[i] ?? 0) + (lattice.till[i] ?? 0)) / 2,
        );
        const cubes = look.cell === "cube";
        const dots = look.cell === "dot";
        for (let i = 0; i < count; i++) {
          const [x, y] = [places[i * 3] ?? 0, places[i * 3 + 1] ?? 0];
          const up = places[i * 3 + 2] ?? 1;
          const [a, b] = [moved[i * 2] ?? 0, moved[i * 2 + 1] ?? 0];
          const [c, d] = [speed[i * 2] ?? 0, speed[i * 2 + 1] ?? 0];
          const own = i * stride;
          state[own] = a;
          state[own + 1] = b;
          state[own + 2] = c;
          state[own + 3] = d;
          const light = state[own + 4] ?? 0;
          const grown = 1 + look.swell * light;
          // One that has all but stopped faces nowhere, or its last trace of speed would turn it for ever.
          const pace = Math.hypot(c, d);
          const going = Math.min(1.5, Math.max(0, pace - 0.05) * 0.06) * look.stretch;
          const far = Math.hypot(x - (midX ?? 0), y - (midY ?? 0)) * lattice.cell;
          const shown = open < 1 ? Math.min(1, Math.max(0, (open * 1.5 - far) * 4)) : 1;
          const along = pace > 0.05 && (dots || look.cell === "line") ? Math.atan2(d, c) : 0;
          const turned =
            look.cell === "line"
              ? wrapped(along) * Math.min(1, light * 1.5, pace - 0.05)
              : dots
                ? along
                : (a - b) * 0.5;
          const size = dots
            ? grown
            : look.cell === "line"
              ? 1 + 0.4 * look.swell * light
              : 0.72 * (1 + 0.3 * look.swell * light);
          const lean = 1.1 * look.stretch;
          sheet.put(
            i,
            x + a,
            y + b,
            cubes ? 0 : turned,
            light,
            cubes ? a * lean : size * (1 + going),
            cubes ? -b * lean : size / (1 + going * 0.35),
            up,
            shown,
          );
        }
        ready(marks, {
          uCells: 0,
          uRoom: cubes ? 1.28 : dots ? (look.dotSize + 3) / lattice.px : 1.12,
        });
        sheet.draw(count);
      },
      release: sheet.release,
    };
  },
  // As quick as a hand that pushes, not one that only lights.
  { pace: 1.3 },
);

/** A stroke looks the same turned half way round. */
const wrapped = (angle: number) => angle - Math.PI * Math.round(angle / Math.PI);
