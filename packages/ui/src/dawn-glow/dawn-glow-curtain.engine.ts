// A smooth curtain of blended colour that hangs from an edge of the box, its foot one slow wave.
import { dawnPainter } from "./dawn-glow.engine";

// uHang: origin, height, wave, softness.
const curtain = `
uniform vec4 uHang;
uniform float uLayers;
void main() {
  vec2 p = at();
  vec2 h = uPointer.xy;
  if (uHang.x > 0.5) { p.y = 1.0 - p.y; h.y = 1.0 - h.y; }
  float t = uClock * 0.6;
  float x = (p.x - 0.5 * wide()) / uScale + shift();
  float near = min(uPointer.z, 2.0);
  float here = near * exp(-(p.x - h.x) * (p.x - h.x) * 9.0);
  float swell = sent(p.x, 0.16);
  vec3 c = vec3(0);
  float most = 0.0;
  for (float i = 2.0; i >= 0.0; i--) {
    if (i >= uLayers) continue;
    // Deeper on one side than on the other.
    float edge = uHang.y * (1.0 + 0.16 * i) + uHang.z * (0.28 * sin(x * 1.9 + 3.3 + 0.35 * sin(t * 0.3) + i * 2.1)
      + 0.06 * sin(x * 3.7 - t * 0.24 + i * 4.0) + 0.03 * sin(x * 5.3 + t * 0.4 + i));
    edge = edge * mix(0.0, 1.0, uOpen) + (0.17 * here * smoothstep(-0.1, 0.5, h.y) + 0.14 * swell) * uOpen;
    float fade = (0.05 + 0.36 * uHang.w) * (0.35 + 0.65 * uOpen);
    float fall = clamp((edge + 0.45 * fade - p.y) / (1.35 * fade), 0.0, 1.0);
    float light = fall * fall * (3.0 - 2.0 * fall);
    // Very soft upright folds.
    float lean = x * 8.2 + 0.8 * sin(p.y * 2.4 + t * 0.3) + 0.5 * sin(x * 2.3 + t * 0.2) + t * 0.2 + i * 1.9;
    float fold = 1.0 + 0.24 * sin(lean) + 0.08 * sin(2.0 * lean + 0.8);
    float across = (p.x / wide() - 0.5) / uScale;
    vec3 hue = hues(across * max(uCount - 1.0, 1.0) + 0.5 * uCount - 0.5 + 0.3 * sin(x * 2.7 + 1.0 + t * 0.2) + 0.2 * sin(p.y * 2.6 + t * 0.35 + x) + (t - 12.0) * 0.05 + i * 1.3);
    float strong = light * fold * (i > 0.0 ? 0.6 : 1.0) * (1.0 + 0.35 * here * smoothstep(0.35, 0.0, abs(p.y - edge)) + 0.25 * swell);
    // Richer than where two colours simply mix.
    hue = max(mix(vec3(dot(hue, vec3(0.3, 0.6, 0.1))), hue, 1.28), 0.0);
    c = hue * strong + c * (1.0 - 0.75 * light * step(i, 1.5));
    most = max(strong, most * (1.0 - light) + strong);
  }
  float m = max(most, 1e-4);
  // Full strength along the edge it hangs from, where the light is.
  float top = exp(-p.y * 5.0) * uOpen;
  lit(c / m, m * (1.0 + 0.3 * top), 0.0);
}`;

/** Draws the curtain, or nothing without WebGL2. */
export const createCurtain = dawnPainter(
  curtain,
  (look) => ({
    uHang: [look.origin === "bottom" ? 1 : 0, look.height, look.waveHeight * 1.2, look.softness],
    uLayers: look.layers,
  }),
  2.2,
);
