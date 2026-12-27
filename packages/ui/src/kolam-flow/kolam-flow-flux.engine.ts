// Small, loose strokes of liquid light on a mostly empty ground. Each is a hairline that wobbles like
// the edge of a drop, with a short, thick and glossy part. They drift, and some join and part again.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

/** How many strokes there are, and how many of them show without the magnet. */
const strokes = [48, 40] as const;

// uForm: turbulence, fluidity, edge width, sharpness. uMore: shimmer, which way they drift (x, y),
// and how many always show. uHand: where the magnet is, which trails behind the pointer.
const place = `
uniform vec4 uForm, uMore;
uniform vec2 uHand;
vec2 spin(vec2 d, float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)) * d; }
vec2 whirl(vec2 p) {
  vec2 d = p - toFlow(uHand);
  float near = exp(-dot(d, d) / (uReach * uReach * 3.0)) * uPointer.z;
  p = toFlow(uHand) + spin(d, near * 1.9) * (1.0 - 0.35 * near);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 from = toFlow(uWaves[i].xy);
    d = p - from;
    float age = uWaves[i].z;
    p = from + spin(d, 3.2 * exp(-dot(d, d) * 8.0) * smoothstep(0.0, 0.6, age) * smoothstep(3.0, 0.7, age));
  }
  return p;
}
float one(float i, int n) { return rnd(ivec3(int(i), n, int(uSeed))); }
void main() {
  float i = float(gl_InstanceID);
  float s = along();
  vec2 room = vec2(halfway() + 0.04, 0.5 * (aspect() * abs(uTurn.y) + abs(uTurn.x)) / uScale + 0.03);
  // About one in five goes with the stroke before it: they meet, join into one, and part again.
  float with_ = i > 0.5 && one(i, 18) < 0.2 ? i - 1.0 : i;
  // Each lives in a stratum of the box, so they scatter evenly, and starts over once it has left.
  float t = uTime * 0.016;
  vec2 seat = fract(vec2(with_ * 0.7548777 + one(0.0, 7), with_ * 0.5698403 + one(0.0, 8)) + uMore.yz * t);
  vec2 from = (seat * 2.0 - 1.0) * room + 0.05 * vec2(sin(uTime * 0.11 + with_ * 2.0), cos(uTime * 0.13 + with_ * 3.0));
  float edge = min(min(seat.x, 1.0 - seat.x), min(seat.y, 1.0 - seat.y));
  // Most are small, and a few are longer than the rest.
  float size = 0.042 + 0.028 * one(i, 2) + 0.04 * pow(one(i, 3), 4.0);
  float beat = uTime * (0.1 + 0.14 * one(i, 9)) + one(i, 10) * TAU;
  if (with_ != i) from += spin(vec2(size * (2.2 + 1.2 * sin(beat)), 0.0), one(i, 16) * TAU);
  float way = one(i, 4) * TAU + 0.4 * sin(uTime * 0.13 + i);
  // Some run round into a closed loop; the rest are a part of one, drawn out.
  bool loop_ = one(i, 5) < 0.3;
  float sweep = (loop_ ? 6.9 : 3.2 + 2.4 * one(i, 6)) * mix(0.7, 1.0, min(uForm.x, 1.0)) * (one(i, 11) < 0.5 ? -1.0 : 1.0);
  float draw_ = loop_ ? 0.25 : 1.0 + 0.8 * one(i, 17);
  vec2 ends[3];
  for (int k = 0; k < 3; k++) {
    float u = s + float(k - 1) * 0.008;
    // The edge of a drop that wobbles: bumps of several lengths, so no bend is like the next.
    float a = (u - 0.5) * sweep;
    float r = 1.0 + uForm.x * (0.22 * sin(a * 2.0 + beat + i) + 0.16 * sin(a * 3.3 - beat * 1.3 + i * 2.1) + 0.045 * sin(a * 5.7 + beat * 1.7 + i * 4.0));
    vec2 p = size * (r * vec2(sin(a), (1.0 - cos(a)) * (loop_ ? 1.0 : 0.7)) * vec2(1.0, 0.8) + vec2((u - 0.5) * draw_, -0.8));
    p = spin(p, way);
    // A whirl carries a stroke along and bends it, but a third as much as it bends the space.
    ends[k] = mix(whirl(from) + p, whirl(from + p), 0.35);
  }
  // One short swell, or two with a hairline between them that breaks as they part.
  float at = 0.5 + 0.24 * sin(beat);
  float apart_ = (0.5 + 0.5 * sin(beat * 1.7)) * 0.4 * uForm.y;
  float body = max(bell((s - at + apart_ * 0.5) / 0.1), (0.3 + 0.6 * one(i, 12)) * bell((s - at - apart_) / 0.06));
  float tail = smoothstep(0.0, 0.1, s) * smoothstep(1.0, 0.9, s);
  tail *= 1.0 - smoothstep(0.75, 0.95, sin(beat * 1.7)) * uForm.y * bell((s - at - apart_ * 0.3) / 0.05);
  vec2 d = ends[1] - toFlow(uHand);
  float near = exp(-dot(d, d) / (uReach * uReach * 3.0)) * uPointer.z;
  // Some show only where the magnet is.
  float shown = i < uMore.w ? 1.0 : near * 1.3;
  shown *= smoothstep(0.0, 0.05, edge) * smoothstep(0.0, 0.25, uDraw * 1.6 - s * 0.7 - 0.5 * one(i, 13));
  float big = 0.35 + 0.65 * one(i, 14);
  float wide = 0.5 * uWide * 1.7 * big * body * uPx * (0.4 + 5.0 * size);
  // Beads of light run along it, which swell it as they pass.
  float bead = uMore.x * pow(0.5 + 0.5 * sin(s * 11.0 - uTime * 1.6 + i * 2.4), 6.0);
  wide = (0.5 * uPx + wide * (1.0 + 0.6 * bead)) * tail + 0.2;
  // It is never wider than its bend is round, or it would fold over itself.
  vec2 a = ends[1] - ends[0], b = ends[2] - ends[1];
  float bend = abs(a.x * b.y - a.y * b.x) / max(pow(length(a), 3.0), 1e-9);
  float most = 0.8 * uScale * uResolution.y / max(bend, 1e-3);
  wide /= sqrt(1.0 + pow(wide / most, 2.0));
  // Room for its own soft edge as well as its glow.
  float glow = max(min((wide * 0.8 + 2.5 * uPx) * uForm.z, most), (1.0 - uForm.w) * (wide * 1.3 + 0.8 * uPx)) + uPx;
  // Where it still overlaps itself, in a sharp corner, each layer gives less light.
  float crowd = min(1.0, 0.9 * most / (wide + glow));
  vLine = vec4(side() * (wide + glow), wide, bead, glow);
  vInk = vec4(ramp(fract(one(i, 15) + 0.25 * s)), shown * tail * crowd * crowd);
  // What can't be seen takes up no pixels.
  lay(ends[1], ends[2], (wide + glow) / uResolution.y * step(0.01, shown));
}`;

const paint = `
uniform vec4 uForm, uMore;
void main() {
  float w = vLine.y;
  float d = abs(vLine.x);
  float k = vLine.x / w;
  float edge = 0.5 + (1.0 - uForm.w) * (w * 1.3 + 0.8 * uPx);
  float line = smoothstep(w + edge, w - edge, d);
  float far = max(d - w, 0.0) / vLine.w;
  float out_ = exp(-far * 3.5) * smoothstep(1.0, 0.5, far) * min(uForm.z, 1.0);
  // A round bead of liquid: white where it faces the light, its colour at the rim, one hard glint.
  // A hairline has none of that white, only its colour.
  float thick = smoothstep(1.0, 2.8, w / uPx);
  float round_ = sqrt(max(1.0 - k * k, 0.0));
  float core = thick * smoothstep(0.62, 0.98, 0.85 * round_ - 0.5 * k);
  float shade = mix(1.0, 0.3 + 0.8 * smoothstep(0.85, -0.2, k) + 0.35 * smoothstep(0.75, 0.95, k), thick);
  float run = vLine.z;
  if (uDark > 0.5) {
    vec3 c = vInk.rgb * (line * shade * 0.95 + out_ * (0.45 + run)) + vec3(1) * line * thick * (core * shade + run * 0.5);
    o = vec4(c * vInk.a, 0);
  } else {
    float glint = thick * smoothstep(0.22, 0.05, abs(k + 0.45)) * line;
    float a = min(line * (0.75 + 0.25 * thick) + out_ * 0.3, 1.0) * vInk.a;
    o = vec4(mix(vInk.rgb * (1.0 - 0.45 * core * thick), vec3(1), min(glint * 0.85 + run * 0.3 * line, 1.0)) * a, a);
  }
}`;

const flux = (): FlowStyle => {
  let hand = [0.5, 0.5];
  return {
    place,
    paint,
    strips: ({ scene: { coarse } }) => [coarse ? strokes[1] : strokes[0], 90],
    uniforms: ({ now, scene: { settings: look }, seconds, fresh }) => {
      const follow =
        fresh || now.near < 0.03 ? 1 : 1 - Math.exp(-seconds / (0.02 + 0.6 * look.pointerLag));
      hand = [now.x, now.y].map((to, i) => (hand[i] ?? to) + (to - (hand[i] ?? to)) * follow);
      const way = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[look.flowTo];
      return {
        uHand: hand,
        uForm: [look.turbulence, look.fluidity, look.edgeWidth, look.sharpness],
        uMore: [look.shimmer, ...way, strokes[1]],
      };
    },
  };
};

/** Draws the flux style, or nothing without WebGL2. */
export const createFlux = (canvas: HTMLCanvasElement) => flowPainter(canvas, 3, flux());
