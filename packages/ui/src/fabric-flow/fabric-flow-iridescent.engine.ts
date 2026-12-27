// A liquid surface that fills the box. Its folds turn the light, and with it the colour, the way a
// film of oil does. They melt into each other; only a few close into a thin, bright crease.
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
    float near = reach(d, uReach * 1.3) * uTrail[i].z;
    c += vec2(-d.y, d.x) * near * uFlow.w * 0.9;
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
  // Every fold is one long bend, and no two beside each other bend quite alike.
  float x = q.x, y = q.y;
  x += uFlow.y * (0.17 * sin(y * 2.7 + x * 0.9 + t) + 0.08 * sin(y * 4.6 - x * 2.3 - t * 0.7));
  y += uFlow.y * 0.16 * sin(x * 3.1 + t * 0.6);
  // Which fold this is, counted across them. They are narrow here and wide there.
  float u = x * (5.6 + 4.0 * uFlow.x);
  u += 0.55 * sin(u * 0.83 + y * 1.9 + uSeed) + 0.35 * sin(u * 0.47 - y * 3.3 + t * 0.9);
  // A calm, pale pool where this is high.
  float pool = smoothstep(0.25, 0.95, 0.5 + 0.3 * sin(x * 2.9 + y * 1.3 + uSeed * 2.0) + 0.3 * sin(y * 2.3 - x * 1.7 + t));
  // A few folds close into a crease for a part of their length: the colour leaps there, less and
  // less toward both ends, and melts back into the fold on either side.
  float leap = 0.0;
  float gleam = 0.0;
  float px = fwidth(u);
  for (int i = 0; i < 5; i++) {
    float own = rnd(ivec3(i, 3, int(uSeed)));
    float other = fract(own * 57.0);
    float d = u - (float(i) - 2.0 + 0.5 * (own - 0.5)) * 1.45;
    float along = (y - (other - 0.5) * 0.7) / (0.23 + 0.15 * own);
    float held = exp(-along * along * along * along);
    float side = smoothstep(-px, px, d);
    leap += held * side * exp(-max(d, 0.0) * 1.5);
    gleam += held * (exp(-abs(d) / (px * 1.4)) + 0.22 * side * exp(-max(d, 0.0) * 5.0));
  }
  // The film turns through its colours across the folds, and drifts along them.
  float film = 0.24 * u + 0.28 * sin(y * 2.6 + x * 1.5 + uSeed) + 0.12 * sin(u * 1.3 - y * 2.6 - t) + 0.3 * leap + t * 0.2;
  film = fract(film) * uCount;
  int which = int(film);
  vec3 hue = mix(uColors[which], uColors[(which + 1) % int(uCount)], smoothstep(0.0, 1.0, fract(film)));
  float lamp = 0.5 + 0.5 * sin(u * 2.6 + 1.5 * sin(y * 2.4 + x) + leap * 2.4);
  hue = mix(vec3(dot(hue, vec3(0.3, 0.6, 0.1))), hue, uHue.y);
  // Pearl: pale all over, with its full colour only in the dips.
  float pearl = 0.6 + uHue.z * (0.5 * (lamp - 0.62) + 0.3 * leap);
  pearl = clamp(mix(pearl, 0.76, 0.6 * pool), 0.08, 0.8);
  // Luminous: the colour is lifted to full light before the pearl goes over it.
  vec3 lum = hue / max(max(hue.r, max(hue.g, hue.b)), 0.01);
  vec3 col = mix(mix(hue, lum, 0.6), vec3(1), pearl);
  // Its light swells and falls slowly along a fold, and is never dark.
  col *= mix(1.0, 0.86, uDark) * (0.98 + 0.045 * sin(y * 3.7 - x * 2.1 + t * 0.8));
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
