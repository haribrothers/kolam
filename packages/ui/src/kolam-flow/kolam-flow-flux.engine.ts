// Loose strokes of liquid light. Each starts as a hairline, curls, swells into a thick and glossy
// part, and thins out again. Strokes drift, and now and then one runs into the next.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

// uForm: turbulence, fluidity, edge width, sharpness. uMore: shimmer, which way they drift (x, y),
// and how many there are. uHand: where the magnet is, which trails behind the pointer.
const place = `
uniform vec4 uForm, uMore;
uniform vec2 uHand;
vec2 whirl(vec2 p) {
  vec2 d = p - toFlow(uHand);
  float near = exp(-dot(d, d) / (uReach * uReach * 3.0)) * uPointer.z;
  float a = near * 1.5;
  p = toFlow(uHand) + mat2(cos(a), sin(a), -sin(a), cos(a)) * d * (1.0 - 0.35 * near);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 from = toFlow(uWaves[i].xy);
    d = p - from;
    float age = uWaves[i].z;
    a = 3.4 * exp(-dot(d, d) * 7.0) * smoothstep(0.0, 0.5, age) * smoothstep(3.0, 0.7, age);
    p = from + mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  }
  return p;
}
float one(float i, int n) { return rnd(ivec3(int(i), n, int(uSeed))); }
void main() {
  float i = float(gl_InstanceID);
  float s = along();
  vec2 room = vec2(halfway() + 0.35, 0.5 * (aspect() * abs(uTurn.y) + abs(uTurn.x)) / uScale + 0.3);
  // Each lives in a stratum of the box, so they scatter evenly, and starts over once it has left.
  float t = uTime * 0.02 * (0.6 + 0.8 * one(i, 1));
  vec2 seat = fract(vec2(i * 0.7548777 + one(0.0, 7), i * 0.5698403 + one(0.0, 8)) + uMore.yz * t);
  vec2 from = (seat * 2.0 - 1.0) * room;
  float edge = min(min(seat.x, 1.0 - seat.x), min(seat.y, 1.0 - seat.y));
  float size = 0.12 + 0.26 * one(i, 2) * one(i, 2) + 0.1 * one(i, 3);
  float way = one(i, 4) * 6.2831 + 0.4 * sin(uTime * 0.13 + i);
  float round_ = uForm.x * (one(i, 5) < 0.4 ? 1.0 : 0.08) * 0.42 * size;
  float bend = (one(i, 6) - 0.5) * 1.8 * uForm.x;
  float beat = uTime * (0.1 + 0.14 * one(i, 9)) + one(i, 10) * 6.2831;
  vec2 ends[2];
  for (int k = 0; k < 2; k++) {
    float u = (s + float(k) * 0.006) * 2.0 - 1.0;
    // It bends only sideways, so it never doubles back into a corner.
    vec2 p = size * vec2(u, 0.5 * bend * u * u + 0.22 * uForm.x * sin(u * 2.6 + beat));
    float curl = 6.2831 * 1.15 * smoothstep(-0.65, 0.65, u - 0.3 * sin(beat * 0.6));
    vec2 ring = round_ * vec2(sin(curl), (1.0 - cos(curl)) * (one(i, 11) < 0.5 ? -1.0 : 1.0));
    p = mat2(cos(way), sin(way), -sin(way), cos(way)) * (p + ring);
    ends[k] = whirl(from + p);
  }
  // One swell, or two with a thread between them that breaks as they part.
  float at = 0.5 + 0.22 * sin(beat);
  float apart_ = (0.5 + 0.5 * sin(beat * 1.7)) * 0.5 * uForm.y;
  float body = max(bell((s - at + apart_ * 0.5) / 0.2), (0.4 + 0.6 * one(i, 12)) * bell((s - at - apart_) / 0.12));
  float tail = smoothstep(0.0, 0.06, s) * smoothstep(1.0, 0.94, s);
  vec2 d = ends[0] - toFlow(uHand);
  float near = exp(-dot(d, d) / (uReach * uReach * 3.0)) * uPointer.z;
  // Some show only where the magnet is.
  float shown = i < uMore.w * 0.62 ? 1.0 : near * 1.3;
  shown *= smoothstep(0.0, 0.08, edge) * smoothstep(0.0, 0.25, uDraw * 1.6 - s * 0.7 - 0.5 * one(i, 13));
  float big = 0.2 + 0.8 * one(i, 14) * one(i, 14);
  float wide = (0.55 + 0.5 * uWide * 4.2 * big * pow(body, 1.4) * (1.0 + 0.5 * near)) * uPx * tail + 0.25;
  float glow = wide * 0.8 * uForm.z + 2.0 * uPx;
  // Beads of light run along it, which swell it as they pass.
  float bead = uMore.x * pow(0.5 + 0.5 * sin(s * 14.0 - uTime * 1.6 + i * 2.4), 6.0);
  wide *= 1.0 + 0.6 * bead;
  vLine = vec4(side() * (wide + glow), wide, bead, body);
  vInk = vec4(ramp(fract(one(i, 15) + 0.25 * s)), shown * tail);
  // What can't be seen takes up no pixels.
  lay(ends[0], ends[1], (wide + glow) / uResolution.y * step(0.01, shown));
}`;

const paint = `
uniform vec4 uForm, uMore;
void main() {
  float w = vLine.y;
  float d = abs(vLine.x);
  float k = vLine.x / w;
  float edge = 0.5 + (1.0 - uForm.w) * w * 0.8;
  float line = smoothstep(w + edge, w - edge, d);
  float out_ = exp(-max(d - w, 0.0) / (0.25 * w * uForm.z + 0.8 * uPx)) * smoothstep(w * (1.0 + 0.8 * uForm.z) + 2.0 * uPx, w, d);
  // A round bead of liquid: white where it faces the light, its colour at the rim, one hard glint.
  float thick = smoothstep(1.2, 4.0, w / uPx);
  float round_ = sqrt(max(1.0 - k * k, 0.0));
  float core = mix(0.35, smoothstep(0.5, 0.95, 0.85 * round_ - 0.5 * k), thick);
  float shade = mix(1.0, 0.3 + 0.8 * smoothstep(0.85, -0.2, k) + 0.35 * smoothstep(0.75, 0.95, k), thick);
  float run = vLine.z;
  if (uDark > 0.5) {
    vec3 c = vInk.rgb * (line * shade * 1.15 + out_ * (0.45 * uForm.z + run)) + vec3(1) * line * (core * shade * 0.95 + run * 0.6);
    o = vec4(c * vInk.a, 0);
  } else {
    float glint = thick * smoothstep(0.22, 0.05, abs(k + 0.45)) * line;
    float a = min(line * (0.75 + 0.25 * thick) + out_ * 0.3 * uForm.z, 1.0) * vInk.a;
    o = vec4(mix(vInk.rgb * (1.0 - 0.45 * core * thick), vec3(1), min(glint * 0.85 + run * 0.3 * line, 1.0)) * a, a);
  }
}`;

const flux = (): FlowStyle => {
  let hand = [0.5, 0.5];
  return {
    place,
    paint,
    strips: ({ scene: { coarse } }) => [coarse ? 30 : 46, 120],
    uniforms: ({ now, scene: { settings: look }, seconds, fresh }) => {
      const follow =
        fresh || now.near < 0.03 ? 1 : 1 - Math.exp(-seconds / (0.02 + 0.6 * look.pointerLag));
      hand = [now.x, now.y].map((to, i) => (hand[i] ?? to) + (to - (hand[i] ?? to)) * follow);
      const way = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[look.flowTo];
      return {
        uHand: hand,
        uForm: [look.turbulence, look.fluidity, look.edgeWidth, look.sharpness],
        uMore: [look.shimmer, ...way, 46],
      };
    },
  };
};

/** Draws the flux style, or nothing without WebGL2. */
export const createFlux = (canvas: HTMLCanvasElement) => flowPainter(canvas, 3, flux());
