// Thick, wet paint wound into one whirl. It is drawn in small square pixels that can be seen, so
// its edges are hard and it costs little.
import { lightFragment } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

// uForm: contrast, lighting, swirl, how far it has turned. uMore: detail, the middle of the whirl,
// and the scale.
const paint = `${lightFragment}
uniform vec4 uForm, uMore;
uniform float uDraw;
mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void main() {
  vec2 p = at();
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
  // One whirl, tighter toward its middle.
  q = spin(uForm.z * 5.2 * exp(-r * 1.7) * uDraw + uForm.w) * q;
  float t = uTime * 0.14;
  vec2 f = q * 3.6 + uSeed * 0.31;
  vec2 broad = f;
  // Each turn folds the last one at a finer size, which draws the paint out into tongues, drops and
  // streaks of every size.
  float fine = 1.15, deep = 0.62 + 0.3 * uMore.x;
  for (float i = 1.0; i < 8.0; i++) {
    f += deep * sin(f.yx * fine + vec2(t + i * 1.7, i * 2.3 - t * 0.8));
    f = mat2(0.8, 0.6, -0.6, 0.8) * f;
    if (i == 3.0) broad = f;
    fine *= 1.36;
    deep *= 0.82;
  }
  // The first colour keeps to the outside and the second to the middle.
  float lean = (smoothstep(0.12, 0.75, r) - 0.5) * 2.7;
  float v = sin(f.x * 1.3) + 0.6 * sin(f.y * 2.1 + f.x) + lean;
  // Drops and islands of the other paint, in a lattice that the first folds have pulled apart.
  v += 2.6 * smoothstep(0.35, 0.8, sin(broad.x * 4.1 + 0.3 * f.y) * sin(broad.y * 4.7 + 0.3 * f.x)) * (v > 0.0 ? -1.0 : 1.0) * smoothstep(0.1, 0.5, abs(v));
  // The third lies where the paint is thin, in patches with folds of their own, and not in the middle.
  float thin = sin(broad.x * 1.7 + 0.5 * f.y) + sin(broad.y * 1.5 - 0.5 * f.x + 1.0) + 0.35 * sin(f.x * 2.2) - 1.1 * smoothstep(0.4, 0.05, r);
  bool dry = thin > 1.17 - uForm.x;
  vec3 hue = dry ? uCount > 2.5 ? uColors[2] : vec3(0) : v > 0.0 ? uColors[0] : uColors[1];
  // How high the paint stands: it falls away toward its edges, and in ripples along each fold.
  float high = min(min(abs(v) * 0.75, abs(thin - 1.17 + uForm.x) * 0.9), 1.0);
  float fold = f.x * 2.6 - f.y * 1.7;
  // Folds finer than the pixels can show would only flicker, so there the paint is smooth.
  float clear = smoothstep(1.8, 0.7, fwidth(fold));
  float ripple = mix(0.6, 0.5 + 0.5 * sin(fold), clear);
  float h = 0.55 * high + 0.45 * ripple;
  vec2 slope = vec2(dFdx(h), -dFdy(h)) * uResolution.y * 0.09;
  float lamp = dot(slope / (length(slope) + 0.5), normalize(vec2(-0.55, -0.85)));
  // From a deep shade to the full colour.
  float tone = mix(1.0, clamp(0.16 + 0.95 * h + 0.35 * lamp, 0.12, 1.0), min(uForm.y * 1.5, 1.0));
  // A wet ridge catches the light in a thin line along its top, where it faces the lamp.
  float ridge = abs(ripple - 0.93) / max(fwidth(ripple), 0.03);
  float shine = dry ? 0.0 : smoothstep(1.0, 0.3, ridge) * smoothstep(0.1, 0.5, lamp) * smoothstep(0.25, 0.6, high) * uForm.y * 1.4 * clear;
  float shown = smoothstep(0.0, 0.2, uDraw * 1.5 - r);
  if (uDark > 0.5) o = vec4(mix(hue * tone * (dry ? 0.1 : 1.0), vec3(1), min(shine, 0.95)) * shown, 0);
  else o = vec4(mix(hue * (dry ? 0.2 : 0.35 + 0.65 * tone), vec3(1), min(shine, 0.95)), 1) * shown;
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
