// One glowing band across the middle of the box, that swells to white and thins to a thread.
import { dawnPainter } from "./dawn-glow.engine";

// uBand: place, wave, ripple, detail. uTint: spread, colour speed, rainbow, layer offset.
const wave = `
uniform vec4 uBand, uTint;
uniform float uTilt;
void main() {
  vec2 p = at();
  vec2 mid = vec2(0.5 * wide(), uBand.x);
  p -= mid;
  p = vec2(p.x * cos(uTilt) - p.y * sin(uTilt), p.x * sin(uTilt) + p.y * cos(uTilt));
  vec2 h = uPointer.xy - mid;
  h = vec2(h.x * cos(uTilt) - h.y * sin(uTilt), h.x * sin(uTilt) + h.y * cos(uTilt));
  float t = uClock * 0.6;
  float x = p.x / uScale + 4.07 + shift();
  float near = min(uPointer.z, 2.0);
  float here = near * exp(-(p.x - h.x) * (p.x - h.x) * 7.0);
  float line = uBand.y * 0.36 * (0.6 * sin(x * 2.6 + t * 0.4 + 2.0) + 0.4 * sin(x * 4.3 - t * 0.31 + 1.0));
  line += uBand.w * 0.035 * sin(x * 7.3 + t * 0.6 + 1.6 * sin(x * 2.1));
  line += uBand.z * 0.018 * sin(x * 19.0 - t * 1.5) * (0.6 + 0.4 * sin(x * 4.0 + t * 0.3));
  line += 0.05 * near * clamp(h.y, -0.6, 0.6) + (h.y - line) * 0.42 * min(here, 1.3);
  // Long bright bodies, and a thread between them.
  float body = 0.5 + 0.5 * sin(x * 8.2 - t * 0.35 + 0.9 * sin(x * 1.7 + t * 0.2));
  body = pow(body, 1.9) * (0.72 + 0.28 * sin(x * 2.3 + 2.0));
  body *= 1.0 + uBand.w * 0.5 * sin(x * 11.0 + t * 0.5);
  float pulse = sent(p.x + mid.x, 0.2);
  body = clamp(body + 0.55 * here + 0.8 * pulse, 0.0, 1.5) * uOpen;
  float far = (0.35 + 1.6 * uTint.x) * (1.0 + 0.25 * here);
  float part = uTint.w * 0.11;
  vec3 c = vec3(0);
  float tone = (p.x / uScale + shift()) * 2.1 + 2.0 + (uClock - 20.0) * uTint.y * 0.12;
  for (float k = -1.0; k < 2.0; k++) {
    float d = p.y - line - k * part * (0.35 + body) * cos(x * 2.0 + k);
    float reach = mix(0.011, 0.075, body) * far;
    // More light hangs below the crest than above it.
    float glow = exp(-abs(d) / (reach * (d > 0.0 ? 1.25 : 0.8)));
    vec3 hue = hues(tone + 0.45 * k);
    vec3 bow = 0.55 + 0.45 * cos(TAU * (tone * 0.22 + 0.12 * k + vec3(0.0, 0.67, 0.33)));
    hue = mix(hue, bow, uTint.z);
    c += hue * glow * mix(0.2, 0.62, body);
  }
  float d = p.y - line;
  float thick = mix(0.0016, 0.017, body) * (0.6 + 0.8 * uTint.x);
  float core = pow(1.0 + d * d / (thick * thick), -1.1);
  float m = max(c.r, max(c.g, c.b));
  float hot = core * (0.1 + 1.15 * body) + 0.2 * body * exp(-abs(d) / (0.035 * far)) + 0.7 * pulse * core;
  lit(c / max(m, 1e-4), (m + core * 0.5) * smoothstep(0.0, 0.25, uOpen), hot * smoothstep(0.0, 0.25, uOpen));
}`;

/** Draws the wave, or nothing without WebGL2. */
export const createWave = dawnPainter(
  wave,
  (look) => ({
    uBand: [look.position, look.waveHeight, look.ripple, look.detail],
    uTint: [look.spread, look.colorSpeed, look.rainbow, look.layerOffset],
    uTilt: (look.tilt * Math.PI) / 180,
  }),
  2,
);
