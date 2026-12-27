// Pools of glowing colour that drift slowly, like embers under ash. The glow is soft, so it is drawn
// at a quarter of the pixels.
import { lightFragment, noiseKit } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

// uForm: bend, detail, contrast, scale. uLean: the sine and cosine of the angle they drift along.
const paint = `${lightFragment}${noiseKit}
uniform vec4 uForm;
uniform vec2 uLean;
uniform float uDraw;
void main() {
  vec2 p = at();
  float lit = 0.0;
  vec2 d = p - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach * 2.0)) * uPointer.z;
  p -= d * near * 0.5;
  lit += near * 0.35;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 e = p - uWaves[i].xy;
    float far = length(e);
    float ring = exp(-pow((far - uWaves[i].z * 0.5) / 0.1, 2.0)) * exp(-uWaves[i].z * 0.9);
    p -= e / max(far, 0.02) * ring * 0.08;
    lit += ring * 0.45;
  }
  float t = uTime * 0.05;
  vec2 q = (p - 0.5 * vec2(uResolution.x / uResolution.y, 1.0)) / uForm.w;
  q = mat2(uLean.x, -uLean.y, uLean.y, uLean.x) * q * vec2(3.5, 4.8);
  // Each turn bends the last one, so the pools run into long necks and drops.
  for (float i = 1.0; i < 4.0; i++) {
    q += uForm.x * 0.62 / i * vec2(sin(q.y * 1.25 * i + t * 3.0 + i * 2.1 + uSeed), cos(q.x * 1.1 * i - t * 2.3 + i * 1.3 + uSeed * 0.7));
    q = mat2(0.8, 0.6, -0.6, 0.8) * q;
  }
  float a = 0.5 + 0.25 * sin(q.x * 1.3 + t * 2.0) + 0.25 * sin(q.y * 1.1 - t) + 0.16 * uForm.y * (soft(q * 2.2, 3) - 0.5);
  float b = 0.5 + 0.5 * sin(q.x * 0.7 - q.y * 0.9 + 1.3);
  float rise = mix(0.7, 0.36, uDraw) + 0.05 * uForm.z;
  float deep = (a + lit * 0.25 - rise) / (0.5 - 0.3 * uForm.z);
  float pool = smoothstep(0.0, 1.0, deep);
  // Where a pool is deepest it is hottest, and its edge is a thin line of light.
  float hot = smoothstep(0.75, 1.15, deep);
  float rim = exp(-pow(deep / 0.035, 2.0)) * smoothstep(0.3, 0.8, b);
  vec3 hue = ramp(clamp(b * 1.2 - 0.1, 0.0, 1.0));
  float light = (pool * (0.6 + 0.25 * hot) * (0.8 + 0.2 * sin(q.x * 3.1 + q.y * 1.7 + 2.0 * a)) + 0.45 * rim) * (1.0 + 0.8 * lit) * smoothstep(0.0, 0.5, uDraw);
  if (uDark > 0.5) o = vec4(mix(hue * hue * 1.35, hue, hot * 0.7) * light + vec3(1, 0.93, 0.85) * hot * 0.16, 0);
  else o = vec4(mix(hue, hue * 0.7, hot * 0.5), 1) * min(light * 1.1, 1.0);
}`;

const currents: EmberStyle = {
  paint,
  size: ({ sheet }) => [sheet.width / 2.5, sheet.height / 2.5],
  uniforms: ({ scene: { settings: look } }) => {
    const angle = (look.angle * Math.PI) / 180;
    return {
      uForm: [look.bend, look.detail, look.contrast, look.scale],
      uLean: [Math.cos(angle), Math.sin(angle)],
    };
  },
};

/** Draws the currents style, or nothing without WebGL2. */
export const createCurrents = (canvas: HTMLCanvasElement) => emberPainter(canvas, 5, currents);
