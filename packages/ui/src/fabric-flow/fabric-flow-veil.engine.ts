// One thin veil of light. Where it folds back on itself its edge is a razor-sharp crease, and the
// light that passes through it fades away from there.
import { clothPainter, radians } from "./fabric-flow.engine";

// uVeil: angle, flow, bend, shine.
// `fold(d, s, w)` is a layer of the veil seen at `d` from its edge: nothing before it, brightest
// on it and fading over `w`. `s` is how soft the edge is.
const veil = `
uniform vec4 uVeil;
float fold(float d, float s, float w) {
  return smoothstep(-s, s, d) * exp(-max(d, 0.0) / w) / sqrt(1.0 + 6.0 * max(d, 0.0) / w);
}
void main() {
  vec2 p = at();
  vec2 c = p - vec2(0.5 * wide() - 0.42, 0.64);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float turn = 2.6 * reach(d, 0.3) * smoothstep(0.0, 0.6, uWaves[i].z) * smoothstep(4.5, 0.8, uWaves[i].z);
    c += (spin(turn) - mat2(1)) * d;
  }
  float hand = reach(p - uPointer.xy, uReach * 1.5) * uPointer.z;
  vec2 from = p - uPointer.xy;
  c -= from / (length(from) + 0.06) * hand * 0.11 + uDrag * hand * 0.6;
  // Along the line from the patch to the far corner, and across it.
  float tip = -atan(0.62, 0.5 * wide() + 0.3) + uVeil.x;
  vec2 q = vec2(cos(tip), sin(tip));
  q = vec2(dot(c, q), dot(c, vec2(-q.y, q.x))) / uScale;
  float t = uTime * 0.22 * uVeil.y + uSeed;
  float x = q.x;
  float f = uVeil.z * (0.06 * sin(x * 2.3 + 0.5 * sin(t)) + 0.03 * sin(x * 5.0 - t) - 0.24 * tanh(x * 4.0));
  float d = q.y - f;
  float here = reach(vec2(x - 0.02, 0), 0.3) ;
  float away = smoothstep(0.1, 0.5, abs(x));
  float s = mix(1.2 / uResolution.y, 0.09, away);
  float glowing = fold(d, s, 0.2 + 0.05 * sin(t * 1.3)) * here;
  // The lit patch of cloth: full colour from the crease inward, with soft folds of its own.
  float low = clamp(d / 0.78, 0.0, 1.0);
  float pleat = 0.74 + 0.26 * sin(d * 19.0 - x * 8.0 + 1.5 * sin(x * 6.0 + t) + t);
  float cloth = smoothstep(-s, s, d) * (1.0 - low) * (1.0 - low) * (1.0 + 1.2 * low) * reach(vec2(x + 0.03, 0), 0.34) * pleat;
  // The layer behind, whose own edge is soft.
  float e = d + 0.07 + 0.05 * sin(x * 4.0 + t * 1.1);
  float behind = fold(-e, 0.05, 0.2) * reach(vec2(x + 0.1, 0), 0.33);
  float tail = fold(d + 0.02, 0.03 + 0.1 * away, 0.1 + 0.12 * max(x, 0.0)) * smoothstep(-0.2, 0.35, x) * exp(-max(x, 0.0) * 0.9);
  float weave = 0.75 + 0.5 * soft(vec2(x * 1.6 + t * 0.3, d * 16.0), 3);
  float light = (0.6 * glowing + 1.1 * cloth + behind * 0.3 + tail * 0.5 * weave) * (1.0 + 0.7 * hand) * smoothstep(0.0, 1.0, uOpen * 1.6 - 0.4 * abs(x));
  float crease = exp(-abs(d) / (1.6 / uResolution.y + 0.004 * away)) * here * here;
  float hot = uVeil.w * (crease * 1.4 + 0.25 * glowing * glowing) * (1.0 + 0.6 * hand) * uOpen;
  // It nears its full colour and stays there, so the cloth keeps its folds where it is brightest.
  light = 1.25 * (1.0 - exp(-1.15 * light));
  lit(ramp(0.15 + 0.75 * abs(x) + 0.6 * d), light, vec3(hot));
}`;

/** Draws the veil style, or nothing without WebGL2. */
export const createVeil = clothPainter(
  veil,
  (look) => ({ uVeil: [radians(look.angle), look.flow, look.bend, look.shine * 1.6] }),
  { wave: 4.5 },
);
