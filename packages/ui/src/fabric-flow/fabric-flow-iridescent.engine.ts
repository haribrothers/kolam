// A liquid surface that fills the box. Its folds turn the light, and with it the colour, the way a
// film of oil does; where two folds meet there is a thin bright crease.
import { clothPainter, radians } from "./fabric-flow.engine";

// uHue: shift, saturation, contrast, shine. uFlow: detail, bend, angle, stir. uLean: lean.
const iridescent = `
uniform vec4 uHue, uFlow;
uniform float uLean;
void main() {
  vec2 mid = vec2(0.5 * wide(), 0.5);
  vec2 p = at();
  float stirred = 0.0;
  vec2 c = p;
  for (int i = 0; i < 8; i++) if (uTrail[i].z > 0.0) {
    vec2 d = p - uTrail[i].xy;
    float near = reach(d, uReach * 0.9) * uTrail[i].z;
    c += vec2(-d.y, d.x) * near * uFlow.w * 1.6;
    stirred = max(stirred, near);
  }
  c -= uDrag * reach(p - uPointer.xy, uReach * 1.5) * uFlow.w * 1.6;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float turn = 5.0 * reach(d, 0.26) * smoothstep(0.0, 0.7, uWaves[i].z) * smoothstep(5.0, 0.9, uWaves[i].z);
    c += (spin(turn) - mat2(1)) * d;
  }
  float near = min(uPointer.z, 1.0);
  // Where the pointer rests the liquid swells a little, and keeps its sheen.
  vec2 rest = p - uPointer.xy;
  float swell = reach(rest, uReach * 1.3) * near;
  c -= rest * swell * 0.4 * uFlow.w;
  stirred = max(stirred, 0.7 * swell * min(uFlow.w, 1.0));
  c -= (uPointer.xy - mid) * 0.03 * uLean * near;
  float t = uTime * 0.16 + uSeed;
  vec2 q = spin(uFlow.z - 0.95) * (c - mid) / uScale;
  q *= mix(1.6, 1.0, uOpen);
  q += uFlow.y * vec2(0.09 * sin(q.y * 2.6 + t), 0.07 * sin(q.x * 2.9 - t * 0.8));
  float many = floor(9.0 + 8.0 * uFlow.x);
  float px = 1.5 / uResolution.y / uScale;
  vec3 col = vec3(0);
  float left = 1.0;
  float over = 9.0;
  float gleam = 0.0;
  // The folds lie over each other like pleats. It looks from the top one down, and stops at the
  // first that hides the rest. No two edges run quite the same way, so some close to a point.
  // Folds too far to the side to reach this place are left out.
  float first = ceil((q.x + 1.55 + 0.38 * abs(q.y) + 0.11 * uFlow.y) / 2.5 * many + 0.45);
  for (float i = min(first, many); i >= 0.0 && left > 0.02; i--) {
    float own = rnd(ivec3(int(i), 3, int(uSeed)));
    float other = fract(own * 57.0);
    float line = (i + 0.9 * (own - 0.5)) / many * 2.5 - 1.3 + (other - 0.5) * 0.75 * q.y;
    line += uFlow.y * (0.04 + 0.07 * own) * sin(q.y * (1.6 + 2.0 * other) + own * 20.0 + t * 1.3);
    float d = i < 1.0 ? q.x + 1.6 : q.x - line;
    float on = smoothstep(-px, px, d);
    if (on > 0.0) {
      // Across a fold the film turns through several colours.
      float film = fract(own * 3.0 + d * 1.7 + 0.18 * sin(q.y * 2.0 + own * 9.0) + t * 0.2) * uCount;
      int k = int(film);
      vec3 hue = mix(uColors[k], uColors[(k + 1) % int(uCount)], smoothstep(0.15, 0.85, fract(film)));
      float lamp = 0.5 + 0.5 * cos(d * 15.0 - 0.7 + 1.2 * sin(q.y * 1.7 + other * 9.0));
      // Mostly pearl, with its full colour in the dips, and shaded where the next fold lies on it.
      float pearl = clamp(0.6 + uHue.z * (0.5 * lamp - 0.27), 0.0, 0.94);
      float shade = 1.0 - uHue.z * (0.5 * exp(-over * 16.0) + 0.22 * (1.0 - lamp));
      hue = mix(vec3(dot(hue, vec3(0.3, 0.6, 0.1))), hue, uHue.y);
      col += left * on * (uDark > 0.5 ? mix(hue, vec3(1), pearl * 0.78) * max(shade, 0.05)
        : mix(hue, vec3(1), clamp(pearl * shade + 0.12, 0.0, 0.94)));
      gleam += left * on * (exp(-d * 150.0) + 0.25 * exp(-d * 28.0));
      left *= 1.0 - on;
    }
    over = min(over, max(-d, 0.0));
  }
  // Turned about the grey of the colour wheel.
  vec3 k = vec3(0.57735);
  col = max(col * cos(uHue.x) + cross(k, col) * sin(uHue.x) + k * dot(k, col) * (1.0 - cos(uHue.x)), 0.0);
  float hot = uHue.w * (gleam + stirred * 0.4);
  col += (1.0 - col) * min(hot, 1.0);
  o = vec4(col, 1);
}`;

/** Draws the iridescent style, or nothing without WebGL2. */
export const createIridescent = clothPainter(
  iridescent,
  (look) => ({
    uHue: [radians(look.hueShift), look.saturation, look.contrast, look.shine],
    uFlow: [look.detail, look.bend, radians(look.angle), look.stir],
    uLean: look.lean,
  }),
  { count: 5, wave: 5 },
);
