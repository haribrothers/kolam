// A net on water. Rings travel over it and draw its lines together on their crests, where they turn
// thick and white, while in the troughs they go almost dark. The water is worked out on a mesh and
// the net is then drawn pixel by pixel where the water has carried it.
import { clamp, scatter } from "../../lib/background/background";
import { lightKit } from "../../lib/light-pass/light-pass";
import { gridPainter, netFragment } from "./interactive-grid.engine";

/** Rings of its own at once: the ones that come by themselves, then those of the wandering light. */
const rings = 8;

// uWater: strength, pace, size, how far a click goes. vWater: where the water under a place has
// come from, and how high it stands, -1 to 1.
// One crest with a trough on both sides of it.
const water = `${lightKit}
uniform vec4 uWater, uRings[${rings}];
uniform vec2 uMesh;
out vec3 vWater;
vec2 moved;
float high;
void ring(vec2 p, vec2 from, float age, float strong, float size) {
  vec2 d = p - from;
  float r = length(d), far = r - age * 0.36 * uWater.y * (0.4 + 0.6 * min(size, 1.5));
  float x = far / (0.125 * size);
  strong *= exp(-x * x) * smoothstep(0.0, 0.35, age) * smoothstep(0.0, 0.06 * size, r);
  float turn = far * TAU / (0.3 * size);
  moved += d / max(r, 1e-3) * sin(turn) * strong * 0.04 * size;
  high += cos(turn) * strong;
}
void main() {
  vec2 q = vec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)) / uMesh;
  vec2 p = q * vec2(uResolution.x / uResolution.y, 1);
  moved = vec2(0);
  high = 0.0;
  for (int i = 0; i < ${rings}; i++) if (uRings[i].w > 0.0)
    ring(p, uRings[i].xy, uRings[i].z, uRings[i].w, uWater.z * (i < 4 ? 1.0 : 0.4));
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0)
    ring(p, uWaves[i].xy, uWaves[i].z * 1.7, 1.7 * smoothstep(1.0, 0.5, uWaves[i].z * 0.6 * uWater.y / uWater.w), uWater.z * 1.15);
  for (int i = 0; i < 8; i++) if (uTrail[i].z > 0.0) {
    float heat = min(uTrail[i].z, 1.0);
    ring(p, uTrail[i].xy, -log(heat) * 1.1 + 0.1, 0.75 * heat, uWater.z * 0.36);
  }
  vWater = vec3(p + moved * uWater.x + vec2(0, 0.02) * high * uWater.x, high * min(uWater.x, 1.4));
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0, 1);
}`;

// Cubes ride the water: they tip with its slope.
const ripple = `${netFragment()}
uniform float uOpen;
in vec3 vWater;
void main() {
  vec2 g = grid(vWater.xy);
  float px = 0.5 * (length(dFdx(g)) + length(dFdy(g)));
  Cell c = cellAt(g);
  float crest = clamp(vWater.z, 0.0, 1.0), trough = clamp(-vWater.z * 2.2, 0.0, 1.0);
  crest *= crest * (3.0 - 2.0 * crest);
  float rest = uRest.x * rimOf(at()) * (1.0 - 0.93 * trough) * uOpen;
  vec3 hue = hueOf(1.0 - crest);
  if (uKind.x == 4.0) {
    vec2 slope = clamp(vec2(dFdx(vWater.z), -dFdy(vWater.z)) * uResolution.y * 0.12, -1.0, 1.0);
    o = shineCube(cube(c.q, slope, px, uInk.x, uCube.z), crest, crest * 0.7, hue, rest);
    return;
  }
  float wide = uInk.x * (1.0 + 1.7 * crest);
  vec2 q = uKind.x == 1.0 ? c.q / (1.0 + 1.5 * crest - 0.3 * trough) : uKind.x == 2.0 ? c.q / vec2(1.0 + 0.3 * crest, 1.0 + 1.5 * crest) : c.q;
  o = shine(marked(q, c.up, px, wide), crest, crest * 0.95, hue, rest);
}`;

export const createRipple = gridPainter(
  (gl, program) => {
    const net = program(ripple, water);
    // Where the pointer has been, each place with its age. One that stands still leaves none.
    let wake: { x: number; y: number; age: number }[] = [];
    let last = [-9, -9];
    return {
      paint({ scene, now, seconds, fresh, eased, ready, open, astray }) {
        const { settings: look, width, height } = scene;
        if (fresh || now.near < 0.02) last = [-9, -9];
        wake = (fresh ? [] : wake)
          .map((one) => ({ ...one, age: one.age + seconds }))
          .filter(({ age }) => age < 5);
        const [x = 0, y = 0] = last;
        if (now.near >= 0.02 && Math.hypot(now.x - x, now.y - y) > 0.09 * look.pointerSize) {
          wake = [...wake, { x: now.x, y: now.y, age: 0 }].slice(-8);
          last = [now.x, now.y];
        }
        const wide = width / height;
        const all = Array.from({ length: rings }, (_, i) => {
          // Each ring is known from the time alone, so any moment can be drawn.
          if (i < 4) {
            if (look.autoRipple === "none") return [0, 0, 0, 0];
            const turn = Math.floor(now.time / look.rippleEvery) - i;
            const age = now.time - turn * look.rippleEvery;
            const from =
              look.autoRipple === "center"
                ? [wide / 2, 0.5]
                : [
                    wide * (0.1 + 0.8 * scatter(turn, look.seed)),
                    0.1 + 0.8 * scatter(turn, look.seed + 1),
                  ];
            return [...from, age, clamp(1.25 - age * 0.16 * look.rippleSpeed, 0, 1)];
          }
          if (!look.wander) return [0, 0, 0, 0];
          const age = (now.time % 0.55) + (i - 4) * 0.55;
          return [...astray(-age), age, 0.5 * (1 - age / 2.2) * (1 - Math.min(1, now.near)) * open];
        });
        const mesh = [128, 72].map((one) => Math.round(one / (1 + eased * 0.2)));
        ready(net, {
          uMesh: mesh,
          uTrail: Array.from({ length: 8 }, (_, i) => {
            const one = wake[i];
            return one ? [one.x, one.y, Math.exp(-one.age / 1.4) * look.pointerPull] : [0, 0, 0];
          }).flat(),
          uRings: all.flat(),
          uWater: [look.rippleStrength, look.rippleSpeed, look.rippleSize, look.clickReach],
          uOpen: open,
        });
        gl.disable(gl.BLEND);
        const [across = 1, down = 1] = mesh;
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, across * 2 + 2, down);
      },
    };
  },
  // It opens on a ring that has just left the middle.
  { rest: 20.7, wave: 4 },
);
