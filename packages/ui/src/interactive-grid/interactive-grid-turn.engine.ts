// Every cell turns to the pointer on a spring of its own: strokes stand round it in rings, like
// filings round a magnet, and cubes turn in space and show their sides.
import { markSheet, springClock, springStep } from "../../lib/spring-net/spring-net";
import { apply } from "../../lib/tilted-plane/tilted-plane";
import { cellField, gridPainter, marksFragment, marksVertex } from "./interactive-grid.engine";

// vState: the stretch each way, or how far a cube has turned; the angle; the light.
// A compass needle: broad in the middle, with one half lit and the other faint.
const turn = `${marksFragment()}
uniform float uMark;
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
}
void main() {
  float px = 0.5 * (length(dFdx(vQ)) + length(dFdy(vQ)));
  float heat = vState.w, rest = uRest.x * vignette() * vMore.y;
  vec3 hue = hueOf(uRainbow > 0.5 ? vState.z / 3.14159 : 1.0 - heat);
  if (uKind.x == 4.0) {
    o = shineCube(cube(vQ, vState.xy, px, uInk.x, uCube.z), heat * vMore.y, vMore.x, hue, rest);
    return;
  }
  float lit = heat * vMore.y, wide = uInk.x * (1.0 + 0.9 * heat);
  vec2 m = marked(vQ, vMore.x, px, wide);
  if (uKind.x == 2.0) {
    float long_ = 0.36 * (1.0 - uInk.z), thick = 0.5 * wide * px;
    vec2 q = vQ;
    float far = segment(q, vec2(-long_, 0), vec2(long_, 0)) - thick;
    if (uInk.w < 0.5) far = max(abs(q.x) - long_, mix(abs(q.y) - thick, far, uInk.w * 2.0));
    if (uMark > 1.5) {
      far = (abs(q.x) / long_ + abs(q.y) / (0.11 + thick) - 1.0) * 0.1;
      rest *= q.x > 0.0 ? 1.3 : 0.35;
      lit *= q.x > 0.0 ? 1.0 : 0.4;
    } else if (uMark > 0.5)
      far = min(far, min(segment(q, vec2(long_, 0), vec2(long_ - 0.2, 0.15)), segment(q, vec2(long_, 0), vec2(long_ - 0.2, -0.15))) - thick);
    m = vec2(clamp(0.5 - far / px, 0.0, 1.0) * broken(0.5 * q.x / long_, px), 0);
  }
  o = shine(m, lit, heat * heat * 0.8, hue, min(rest, 1.0));
}`;

/** How far apart two turns of a cell are that look the same. */
const alike = (cell: string, shape: string, mark: string) => {
  if (cell === "line") return mark === "line" ? Math.PI : Math.PI * 2;
  if (cell === "dot" || cell === "cube" || shape === "circle") return Math.PI * 2;
  if (cell === "shape" && shape === "hexagon") return Math.PI / 3;
  return cell === "shape" && shape === "triangle" ? (Math.PI * 2) / 3 : Math.PI / 2;
};
const wrap = (angle: number, around: number) => angle - around * Math.round(angle / around);
const ways = { around: Math.PI / 2, toward: 0, spiral: Math.PI / 4, poles: 0 };
/** What is kept for each cell: its turn, its speed, its light, and a cube's other turn and speed and how full of light it is. */
const stride = 6;

export const createTurn = gridPainter(
  (gl, program) => {
    const marks = program(turn, marksVertex());
    const sheet = markSheet(gl);
    const clock = springClock();
    const cells = cellField(stride);
    let last = [0, 0];
    let aged: number[] = [];
    return {
      paint({ scene, now, seconds, fresh, lattice, hand, heat, open, ready }) {
        const { settings: look, still } = scene;
        const { places, state } = cells(scene, lattice, fresh);
        const count = places.length / 3;
        const here = apply(lattice.to, hand);
        if (fresh) last = [...here];
        const before = last;
        last = [...here];
        const cubes = look.cell === "cube";
        const around = alike(look.cell, look.shape, look.mark);
        const reach = 0.36 * look.pointerSize;
        const pace = 17 - 13 * look.inertia;
        const loss = 2 * (1 - 0.86 * look.bounce);
        const most = look.maxAngle / 90;
        const salt = look.seed * 12.9898;
        const rings = now.waves.map((one) => ({
          at: apply(lattice.to, [one.x, one.y]),
          front: one.age * 0.8,
        }));
        const speed = here.map((to, i) =>
          Math.max(-60, Math.min(60, (to - (before[i] ?? 0)) / Math.max(seconds, 0.004))),
        );
        // Without a pointer the pull of the middle is as strong as ever, only unlit.
        const pull = cubes ? Math.min(1.6, heat) : 1;

        const step = (share: number, settle: boolean) => {
          const x = (before[0] ?? 0) + (here[0] - (before[0] ?? 0)) * share;
          const y = (before[1] ?? 0) + (here[1] - (before[1] ?? 0)) * share;
          for (let i = 0; i < count; i++) {
            const [dx, dy] = [x - (places[i * 3] ?? 0), y - (places[i * 3 + 1] ?? 0)];
            const far = Math.hypot(dx, dy) * lattice.cell;
            const at = i * stride;
            const own = Math.sin(i * 78.233 + salt) * 43758.5453;
            const odd = (own - Math.floor(own) - 0.5) * look.scatter;
            let to = Math.atan2(dy, dx) + ways[look.mode];
            if (look.mode === "poles") {
              // The field between two poles, one on each side of the pointer.
              const gap = 0.16 / lattice.cell;
              const [a, b] = [(dx + gap) ** 2 + dy * dy + 0.2, (dx - gap) ** 2 + dy * dy + 0.2];
              to = Math.atan2(dy / a - dy / b, (dx + gap) / a - (dx - gap) / b);
            }
            const near = Math.exp(-((far / reach) ** 2));
            let wants = [wrap(to + odd * Math.PI, around) * most, 0];
            if (cubes) {
              const lean = (look.maxAngle / 2) * (Math.PI / 180) * pull;
              // The one under the pointer faces the viewer; those round it turn the most.
              const much = lean * near * Math.min(1, (far / (0.35 * reach)) ** 1.5) * 1.35;
              const [a, b] = [Math.cos(to + odd * 3), Math.sin(to + odd * 3)];
              wants = [Math.min(lean, much) * a, -Math.min(lean, much) * b];
            }
            const quick = pace / (1 + look.delay * far * 2.2);
            for (let j = 0; j < (cubes ? 2 : 1); j++) {
              const [turned, moving] = [at + j * 3, at + 1 + j * 3];
              const off = wrap((state[turned] ?? 0) - (wants[j] ?? 0), around);
              if (settle) {
                state[turned] = wants[j] ?? 0;
                continue;
              }
              let pacing = state[moving] ?? 0;
              pacing += (-quick * quick * off - loss * quick * pacing) * springStep;
              // A quick sweep spins the cubes it brushes.
              if (cubes)
                pacing += (speed[j] ?? 0) * (j ? -1 : 1) * near * near * look.brush * 0.05 * pull;
              state[moving] = pacing;
              state[turned] = (state[turned] ?? 0) + pacing * springStep;
            }
            const light = Math.min(1, heat * near);
            const old = state[at + 2] ?? 0;
            state[at + 2] = settle ? light : old + (light - old) * (light > old ? 0.14 : 0.012);
            state[at + 5] = settle ? 0 : (state[at + 5] ?? 0) * 0.985;
          }
        };
        if (still || fresh) step(1, true);
        else clock(seconds, (share) => step(share, false));
        // A ring kicks each cell once, as it passes.
        for (const [k, { at, front }] of rings.entries()) {
          const back = (aged[k] ?? 9) > front ? 0 : (aged[k] ?? 0);
          for (let i = 0; i < count; i++) {
            const far =
              Math.hypot((places[i * 3] ?? 0) - at[0], (places[i * 3 + 1] ?? 0) - at[1]) *
              lattice.cell;
            if (far < back || far >= front || far > look.clickReach) continue;
            const strong = 1 - (far / look.clickReach) ** 2;
            const cell = i * stride;
            state[cell + 1] = (state[cell + 1] ?? 0) + (cubes ? 20 : 30) * strong;
            if (cubes) state[cell + 4] = (state[cell + 4] ?? 0) + 14 * strong;
            state[cell + 5] = strong;
            state[cell + 2] = Math.max(state[cell + 2] ?? 0, 0.3 + 0.7 * strong);
          }
        }
        aged = rings.map(({ front }) => front);

        const numbers = sheet.numbers(count);
        const round = look.cell === "dot" || (look.cell === "shape" && look.shape === "circle");
        // Cells that turn need room for their corners.
        const size = look.cell === "line" ? 1 : look.cell === "dot" ? 1.5 : 0.7;
        const middle = apply(lattice.to, [scene.width / scene.height / 2, 0.5]);
        for (let i = 0; i < count; i++) {
          const [x = 0, y = 0, up = 1] = places.subarray(i * 3, i * 3 + 3);
          const [angle = 0, , light = 0, level = 0, , full = 0] = state.subarray(
            i * stride,
            (i + 1) * stride,
          );
          const long =
            look.cell === "line"
              ? look.markLength * (1 + look.stretch * 0.45 * light) * 1.2
              : size * (1 + (look.cell === "dot" ? 1 : 0.28) * look.stretch * light);
          // Turning shows nothing on a round cell, so it leans the way it would point.
          const aside = round ? 0.28 : 0;
          const far = Math.hypot(x - middle[0], y - middle[1]) * lattice.cell;
          const shown = open < 1 ? Math.min(1, Math.max(0, (open * 1.5 - far) * 4)) : 1;
          const flat = look.cell === "line" ? 1 : long;
          numbers.set(
            cubes
              ? [x, y, 0, light, angle, level, full, shown]
              : [
                  x + Math.cos(angle) * aside,
                  y + Math.sin(angle) * aside,
                  round ? 0 : angle,
                  light,
                  long * shown,
                  flat,
                  up,
                  shown,
                ],
            i * 8,
          );
        }
        ready(marks, {
          uCells: 0,
          uRoom: cubes ? 1.5 : 1.12,
          uMark: ["line", "arrow", "needle"].indexOf(look.mark),
        });
        sheet.draw(count);
      },
      release: sheet.release,
    };
  },
  { home: true },
);
