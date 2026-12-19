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
  c -= (uPointer.xy - mid) * 0.06 * uLean * near;
  float t = uTime * 0.16 + uSeed;
  vec2 q = spin(uFlow.z) * (c - mid) * 2.1 / uScale;
  q *= mix(1.6, 1.0, uOpen);
  // Each turn bends the last one, so the folds run into each other.
  float octaves = 1.4 + 2.6 * uFlow.x;
  for (float i = 1.0; i < 5.0; i++) {
    float w = clamp(octaves - i + 1.0, 0.0, 1.0) * uFlow.y;
    q += w * 0.62 / i * sin(q.yx * vec2(1.3, 1.7) * i + vec2(t, -t * 0.8) * (0.6 + 0.4 * i) + i * 2.1);
  }
  float a = q.x * 1.5 + 0.4 * q.y;
  float h = abs(sin(a));
  float valley = 1.0 - h;
  float lamp = 0.5 + 0.5 * sin(a * 2.0 + 0.8 + q.y * 0.7);
  float crease = exp(-h * 34.0) + 0.2 * exp(-h * 7.0);
  float film = a * 0.16 + 0.1 * q.y + 0.12 * lamp + t * 0.12;
  film = fract(film) * uCount;
  int i = int(film);
  vec3 hue = mix(uColors[i], uColors[(i + 1) % int(uCount)], smoothstep(0.0, 1.0, fract(film)));
  // Turned about the grey of the colour wheel.
  vec3 k = vec3(0.57735);
  hue = hue * cos(uHue.x) + cross(k, hue) * sin(uHue.x) + k * dot(k, hue) * (1.0 - cos(uHue.x));
  hue = max(mix(vec3(dot(hue, vec3(0.3, 0.6, 0.1))), hue, uHue.y), 0.0);
  float pale = 0.75 * pow(lamp, 3.0);
  float light = 1.06 - uHue.z * (0.5 - 0.5 * lamp) - 0.2 * uHue.z * valley * valley;
  // On a light page its shadows are its own colours and its lights are paler, never grey.
  vec3 col = uDark > 0.5 ? mix(hue, vec3(1), pale * 0.6) * max(light, 0.05)
    : mix(clamp(mix(vec3(dot(hue, vec3(0.33))), hue, 1.3), 0.0, 1.0), vec3(1), clamp(0.28 + 1.05 * (light - 0.55), 0.0, 0.92));
  float hot = uHue.w * (crease * 1.1 + stirred * 0.4);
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
