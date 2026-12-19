// Thick, wet paint wound into one whirl. It is drawn in small square pixels that can be seen, so
// its edges are hard and it costs little.
import { lightFragment } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

// uForm: contrast, lighting, swirl, how far it has turned. uMore: detail, the middle of the whirl,
// and the scale. The paint's height is worked out three times, for its slope under the lamp.
const paint = `${lightFragment}
uniform vec4 uForm, uMore;
uniform float uDraw;
mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
vec3 wet(vec2 at_) {
  vec2 p = at_;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float age = uWaves[i].z;
    p = uWaves[i].xy + spin(-4.5 * exp(-dot(d, d) * 14.0) * smoothstep(0.0, 0.6, age) * smoothstep(3.0, 0.8, age)) * d;
  }
  vec2 d = p - uPointer.xy;
  p -= d * 0.55 * exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  vec2 eye = uMore.yz + (uPointer.xy - uMore.yz) * 0.22 * uPointer.z;
  vec2 q = (p - eye) / uMore.w;
  float r = length(q);
  q = spin(uForm.z * 5.2 * exp(-r * 1.7) * uDraw + uForm.w) * q;
  float t = uTime * 0.16;
  vec2 f = q * 3.1 + uSeed * 0.31;
  // Each turn folds the last one, which draws the paint out into tongues and streaks.
  for (float i = 1.0; i < 5.0; i++) {
    f += vec2(sin(f.y * (0.9 + 0.22 * i) + t + i * 1.7), cos(f.x * (1.1 + 0.18 * i) - t * 0.8 + i * 2.3)) * (0.55 + 0.35 * uMore.x) / (0.55 + 0.35 * i);
    f *= mat2(0.96, 0.28, -0.28, 0.96) * 1.08;
  }
  float v = sin(f.x * 1.1 + 0.6 * sin(f.y * 1.3)) + 0.55 * cos(f.y * 0.9 - f.x * 0.4);
  return vec3(v, f.x - f.y, r);
}
void main() {
  vec2 p = at();
  float e = 1.0 / uResolution.y;
  vec3 c = wet(p);
  vec2 slope = vec2(wet(p + vec2(e, 0)).x - c.x, wet(p + vec2(0, e)).x - c.x) / e;
  // The first colour keeps to the outside and the second to the middle; the third is in the gaps.
  float lean = (smoothstep(0.1, 0.75, c.z) - 0.5) * 1.5;
  float v = c.x + lean;
  float gap = 0.08 + 0.34 * uForm.x;
  vec3 hue = v > gap ? uColors[0] : v < -gap ? uColors[1] : uCount > 2.5 ? uColors[2] : vec3(0);
  bool dry = abs(v) <= gap;
  // A thin streak of the other colour runs inside each.
  float streak = abs(fract(c.y * 0.35 + c.x * 0.4) - 0.5);
  if (!dry && streak < 0.035 + 0.02 * uMore.x) { hue = v > 0.0 ? uColors[1] : uColors[0]; }
  float steep = length(slope);
  vec2 n = slope / (steep + 1.2);
  float lamp = dot(n, normalize(vec2(-0.55, -0.85)));
  float edge = exp(-pow((abs(v) - gap - 0.12) / 0.07, 2.0));
  float shine = smoothstep(0.35, 0.8, lamp) * edge + smoothstep(0.8, 0.87, lamp) * 0.6;
  float tone = 0.86 + uForm.y * (0.5 * lamp - 0.1);
  float shown = smoothstep(0.0, 0.2, uDraw * 1.5 - c.z);
  vec3 ink = hue * tone * (dry ? 0.1 : 1.0);
  if (uDark > 0.5) o = vec4((ink + vec3(1) * shine * uForm.y * (dry ? 0.1 : 0.9)) * shown, 0);
  else o = vec4(min(mix(hue * (dry ? 0.16 : 1.0) * mix(1.0, tone, 0.7), vec3(1), min(shine * uForm.y, 1.0) * 0.9), 1.0), 1) * shown;
}`;

const swirl: EmberStyle = {
  paint,
  blocks: true,
  size: ({ scene: { settings: look, width, height } }) => [
    width / look.pixelSize,
    height / look.pixelSize,
  ],
  uniforms: ({ now, scene: { settings: look, width, height } }) => ({
    uForm: [look.contrast, look.lighting, look.swirl, now.time * 0.12 * look.turn],
    uMore: [look.detail, (0.5 * width) / height + look.offsetX, 0.5 + look.offsetY, look.scale],
  }),
};

/** Draws the swirl style, or nothing without WebGL2. */
export const createSwirl = (canvas: HTMLCanvasElement) => emberPainter(canvas, 3, swirl);
