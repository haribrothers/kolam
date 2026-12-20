// Cells that light up near the pointer, stay lit a moment and go out one by one. A small sheet
// with a pixel for each cell remembers how lit it is; the net is then drawn pixel by pixel.
import { bindSheets, makeSheet, type Sheet } from "../../lib/light-pass/light-pass";
import { apply } from "../../lib/tilted-plane/tilted-plane";
import { type GridFrame, gridPainter, netFragment } from "./interactive-grid.engine";

/** Longest a cell can stay lit, in seconds: the sheet keeps the time left as a share of it. */
const longest = 12;

// The pixel of a cell, which stays its own while the grid drifts.
const stateKit = `
uniform sampler2D uState;
uniform vec2 uSize;
uniform vec4 uFade;
ivec2 pixelOf(ivec2 id) { ivec2 s = ivec2(uSize); return ((id % s) + s) % s; }
float leftOf(vec4 s) { return (s.x + s.y / 255.0) * ${longest}.0; }
float litOf(vec4 s) { return s.z * smoothstep(0.0, uFade.x, leftOf(s)); }
`;

// uHand: where the light was and is, in the grid. uLight: its strength, its reach in cells, its
// falloff (or -1 to light one cell alone). uFade: fade time, hold, trail. uClick: the ring's pace
// and reach, in cells.
// A click's ring stays a ring: the cells it has passed go out soon.
const remember = `${netFragment()}${stateKit}
uniform vec4 uHand, uLight;
uniform vec2 uClick;
uniform float uSeconds;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 mid = cellAt(grid(vec2(0.5 * uResolution.x / uResolution.y, 0.5))).id;
  ivec2 id = c + ivec2(uSize) * ivec2(round(vec2(mid - c) / uSize));
  vec2 at_ = middleOf(id);
  vec4 old = texelFetch(uState, c, 0);
  float left = max(leftOf(old) - uSeconds, 0.0);
  vec2 run = uHand.zw - uHand.xy;
  float along = clamp(dot(at_ - uHand.xy, run) / max(dot(run, run), 1e-5), 0.0, 1.0);
  float far = distance(at_, uHand.xy + run * along) / uLight.y;
  float light = uLight.z < 0.5 ? smoothstep(1.0, 0.0, far) : uLight.z < 1.5 ? max(1.0 - far, 0.0) : step(far, 0.8);
  if (uLight.z < 0.0) light = cellAt(uHand.zw).id == id ? 1.0 : 0.0;
  light *= uLight.x;
  float ring = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float front = uWaves[i].z * uClick.x;
    ring = max(ring, step(abs(distance(at_, uWaves[i].xy) - front), 0.75) * smoothstep(1.0, 0.6, front / uClick.y));
  }
  light = min(max(light, ring), 1.0);
  if (light > 0.02 && light >= old.z * smoothstep(0.0, uFade.x, left)) {
    left = uFade.x + uFade.y + uFade.z * 2.4 * rnd(ivec3(id, 5)) * rnd(ivec3(id, 6));
    if (ring >= light) left = uFade.x * (0.65 + 0.35 * rnd(ivec3(id, 5)));
    old.z = light;
  }
  left = min(left / ${longest}.0, 1.0) * 255.0;
  o = vec4(floor(left) / 255.0, fract(left), old.z, 1);
}`;

// The way out of a cell across its nearest side. Dots and strokes stand alone, so they swell to
// carry as much light as a whole cell. Brightest where lines cross.
const light = `${netFragment()}${stateKit}
uniform float uTwinkle, uOpen;
float heatOf(ivec2 id) {
  float own = rnd(ivec3(id, 7));
  float wink = pow(0.5 + 0.5 * sin(uTime * (0.5 + own) + own * 60.0), 6.0) * step(1.0 - 0.5 * uTwinkle, rnd(ivec3(id, 8)));
  return max(litOf(texelFetch(uState, pixelOf(id), 0)), 0.85 * wink * step(0.001, uTwinkle));
}
vec2 outward(vec2 q, float up) {
  if (uKind.x != 3.0 || uKind.y > 2.5) return abs(q.x) > abs(q.y) ? vec2(sign(q.x), 0) : vec2(0, sign(q.y));
  float sides = uKind.y == 0.0 ? 6.0 : uKind.y == 1.0 ? 3.0 : 4.0, part = TAU / sides;
  float turn = uKind.y == 0.0 ? 0.0 : uKind.y == 1.0 ? part * 0.25 : part * 0.5;
  float a = round((atan(q.y * up, q.x) + turn) / part) * part - turn;
  return vec2(cos(a), sin(a) * up);
}
void main() {
  vec2 p = at(), g = grid(p);
  float px = 0.5 * (length(dFdx(g)) + length(dFdy(g)));
  Cell c = cellAt(g);
  float own = heatOf(c.id), heat = own;
  vec2 side = rim(c.q, c.up);
  bool net = uInk.z < 0.01 && uInk.w < 0.01 && (uKind.x == 0.0 || (uKind.x == 3.0 && uKind.y != 3.0));
  if (net && side.x < px * 4.0) heat = max(heat, heatOf(cellAt(g + outward(c.q, c.up) * (2.0 * side.x + 0.04)).id));
  float far = length(p - vec2(0.5 * uResolution.x / uResolution.y, 0.5));
  float in_ = uOpen < 1.0 ? smoothstep(0.0, 0.2, uOpen * 1.5 - far - 0.2 * rnd(ivec3(c.id, 2))) : 1.0;
  float rest = uRest.x * rimOf(at()) * in_;
  vec3 hue = hueOf(uRainbow > 0.5 ? far * 1.6 : 1.0 - heat);
  if (uKind.x == 4.0) {
    o = shineCube(cube(c.q, vec2(0.5, -0.42) * (1.0 + 0.35 * own), px, uInk.x, uCube.z), own * in_, own * own * 0.6, hue, rest);
    return;
  }
  float swell = 1.0 + 1.9 * heat;
  if (uKind.x == 1.0) { c.q /= swell; px /= swell; }
  if (uKind.x == 2.0) c.q.y /= swell;
  vec2 m = marked(c.q, c.up, px, uInk.x * (1.0 + heat));
  float cross_ = uKind.x == 1.0 || uKind.x == 2.0 ? 0.25 : smoothstep(0.2, 0.5, abs(side.y));
  o = shine(vec2(m.x, 0), heat * in_, heat * (0.25 + 0.8 * cross_), hue, rest);
  o = over(o, shine(vec2(0, m.y), own * in_, 0.0, hue, rest));
}`;

const falloffs = ["smooth", "linear", "sharp"];

export const createLight = gridPainter(
  (gl, program) => {
    const [memory, net] = [program(remember), program(light)];
    let sheets: Sheet[] = [];
    let last: readonly [number, number] | undefined;

    const step = (frame: GridFrame, hand: readonly [number, number], seconds: number) => {
      const { scene, now, lattice, heat, ready, cover } = frame;
      const { settings: look, height } = scene;
      const [before, after] = sheets;
      if (!before || !after) return;
      const at = apply(lattice.to, hand);
      const from = last ?? at;
      last = at;
      bindSheets(gl, before.texture);
      ready(memory, {
        uState: 0,
        uSize: [after.width, after.height],
        uSeconds: seconds,
        uHand: [...from, ...at],
        uLight: [
          heat,
          // The wandering light reaches further, so the grid is never quiet before the pointer comes.
          Math.max(0.75, ((now.near < 0.02 ? 0.28 : 0.2) * look.pointerSize * height) / lattice.px),
          look.reach === "cell" ? -1 : falloffs.indexOf(look.falloff),
          0,
        ],
        uFade: [look.fadeTime, look.hold, look.trail, 0],
        uClick: [0.75 / lattice.cell, look.clickReach / lattice.cell],
        uWaves: [0, 1, 2].flatMap((i) => {
          const one = now.waves[i];
          return one ? [...apply(lattice.to, [one.x, one.y]), Math.max(one.age, 1e-3)] : [0, 0, 0];
        }),
      });
      cover(after);
      sheets = [after, before];
    };

    return {
      paint(frame) {
        const { scene, sheet, seconds, fresh, lattice, hand, open, ready, cover } = frame;
        const { settings: look, still } = scene;
        const [wide, high] = [0, 1].map((i) => (lattice.till[i] ?? 0) - (lattice.from[i] ?? 0));
        const diamond = look.cell === "shape" && look.shape === "diamond";
        const both = (wide ?? 0) + (high ?? 0);
        const size = (diamond ? [both, both] : [(wide ?? 0) * 2, (high ?? 0) * 1.16]).map((one) =>
          Math.min(2048, Math.ceil(one) + 8),
        ) as [number, number];
        if (fresh || sheets[0]?.width !== size[0] || sheets[0].height !== size[1]) {
          for (const one of sheets) one.release();
          sheets = [makeSheet(gl, ...size), makeSheet(gl, ...size)];
          last = undefined;
        }
        gl.disable(gl.BLEND);
        // A still frame holds the trail of a light that has been wandering for a while.
        if (still && look.wander)
          for (let i = 40; i > 0; i--) step(frame, frame.astray(-i * 0.04), 0.04);
        step(frame, hand, still ? 0 : Math.min(seconds, 0.1));
        bindSheets(gl, sheets[0]?.texture);
        ready(net, {
          uState: 0,
          uSize: size,
          uFade: [look.fadeTime, look.hold, look.trail, 0],
          uTwinkle: look.twinkle,
          uOpen: open,
        });
        cover(sheet);
      },
      release() {
        for (const one of sheets) one.release();
      },
    };
    // Quick enough to draw a tail of lit cells behind it.
  },
  { pace: 1.1 },
);
