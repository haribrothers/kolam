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
  float heat = vState.w, rest = uRest.x * vignette() * vMore.y;
  vec3 hue = hueOf(uRainbow > 0.5 ? length(vPlace) * 0.1 : 1.0 - heat);
  if (uKind.x == 4.0) o = shineCube(cube(vQ, vState.xy, px, uInk.x, uCube.z), heat, heat * 0.5, hue, rest);
  else o = shine(marked(vQ, vMore.x, px, uInk.x * (1.0 + heat)), heat * vMore.y, heat * heat * 0.75, hue, rest);
}`;

/** What is kept for each cell: how far it has moved, its speed, and its light. */
const stride = 5;

export const createSpring = gridPainter(
  (gl, program) => {
    const marks = program(spring, marksVertex());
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
        const flares = new Float32Array(count);
        const wanders = now.near < 0.02;
        const reach = (0.13 * look.pointerSize) / lattice.cell;
        const force = springOf(look.returnTime, look.bounce);
        const tension = look.tension * 0.5;

        const run = (
          from: readonly number[],
          to: readonly number[],
          share: number,
          pace: number[],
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
            let flare = 0;
            for (const one of rings) {
              const ox = (places[i * 3] ?? 0) - one.at[0];
              const oy = (places[i * 3 + 1] ?? 0) - one.at[1];
              const far = Math.hypot(ox, oy) + 1e-3;
              const off = (far * lattice.cell - one.front) / 0.05;
              if (off * off > 6) continue;
              const hit = Math.exp(-off * off) * one.strong;
              flare = Math.max(flare, hit);
              const kick = (hit * 1.5) / lattice.cell;
              speed[a] = (speed[a] ?? 0) + (ox / far) * kick * springStep * 8;
              speed[b] = (speed[b] ?? 0) + (oy / far) * kick * springStep * 8;
            }
            flares[i] = flare;
          }
          net.step(force, tension);
          for (let i = 0; i < count; i++) {
            const far = Math.hypot(moved[i * 2] ?? 0, moved[i * 2 + 1] ?? 0);
            const going = Math.hypot(speed[i * 2] ?? 0, speed[i * 2 + 1] ?? 0);
            // Those beside a pointer that stands still stay lit too.
            const [dx, dy] = [(places[i * 3] ?? 0) - x, (places[i * 3 + 1] ?? 0) - y];
            const near = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
            // A click's ring flares past that, so it shows among dots that are lit already.
            const light = Math.max(
              Math.min(1, far * 0.85 + going * 0.035 + 0.6 * near * Math.min(1, heat)),
              1.7 * (flares[i] ?? 0),
            );
            const old = state[i * stride + 4] ?? 0;
            state[i * stride + 4] = old + (light - old) * (light > old ? 0.2 : 0.011);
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
              for (const share of [0.5, 1]) run(from, to, share, paceOf(from, to, 1 / 60));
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

        const numbers = sheet.numbers(count);
        const cubes = look.cell === "cube";
        const dots = look.cell === "dot";
        for (let i = 0; i < count; i++) {
          const [x = 0, y = 0, up = 1] = places.subarray(i * 3, i * 3 + 3);
          const [a, b] = [moved[i * 2] ?? 0, moved[i * 2 + 1] ?? 0];
          const [c, d] = [speed[i * 2] ?? 0, speed[i * 2 + 1] ?? 0];
          state.set([a, b, c, d], i * stride);
          const light = state[i * stride + 4] ?? 0;
          const grown = 1 + look.swell * light;
          const going = Math.min(1.5, Math.hypot(c, d) * 0.06) * look.stretch;
          const middle = [
            x - (lattice.from[0] + lattice.till[0]) / 2,
            y - (lattice.from[1] + lattice.till[1]) / 2,
          ];
          const far = Math.hypot(...middle) * lattice.cell;
          const shown = open < 1 ? Math.min(1, Math.max(0, (open * 1.5 - far) * 4)) : 1;
          const along = dots || look.cell === "line" ? Math.atan2(d, c) : 0;
          const turned =
            look.cell === "line"
              ? wrapped(along) * Math.min(1, light * 1.5)
              : dots
                ? along
                : (a - b) * 0.5;
          const size = dots
            ? grown
            : look.cell === "line"
              ? 1 + 0.4 * look.swell * light
              : 0.72 * (1 + 0.3 * look.swell * light);
          numbers.set(
            cubes
              ? [x + a, y + b, 0, light, a * 1.1 * look.stretch, -b * 1.1 * look.stretch, up, shown]
              : [
                  x + a,
                  y + b,
                  turned,
                  light,
                  size * (1 + going),
                  size / (1 + going * 0.35),
                  up,
                  shown,
                ],
            i * 8,
          );
        }
        ready(marks, {
          uCells: 0,
          uRoom: cubes ? 1.4 : dots ? (look.dotSize + 3) / lattice.px : 1.12,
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
