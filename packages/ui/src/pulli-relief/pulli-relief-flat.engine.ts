// A level wall: each column rises and falls with a band of the sound. It stands on a floor that gives
// it back, shorter and dimmer, and a second, taller wall stands far fainter behind it. It stays
// upright whichever way it heads.
import { pulliRelief } from "./pulli-relief.engine";
import { lieKit } from "./pulli-relief-plane.engine";

const surface = `${lieKit}void look() {
  vec2 plane = lie();
  vec2 q = plane / size + vec2(uMove.y * cos(uMove.x), 0) + seed;
  float one = floor(p.x / (uGrid.x / uResolution.y) + 0.5);
  float band = q.x * 2.0;
  float t = uTime;
  float sound = 0.72 * noise(vec2(band * 1.6, t * 0.55)) + 0.28 * noise(vec2(band * 5.0 + 9.0, t * 1.1));
  sound += uShape.w * 0.6 * (noise(vec2(one * 0.9, t * 1.5)) - 0.5);
  float swell = 0.28 + 0.9 * exp(-pow(abs(p.x - 0.3 * sin(t * 0.21)), 2.0) * 1.6);
  float most = uMore.x * swell * uShape.y * (0.08 + 1.0 * pow(max(sound, 0.0), 1.3));
  float level = clamp(most + swollen * 0.25 + passing * 0.2, 0.03, 0.96);
  float above = plane.y + 0.22;
  float up = above > 0.0 ? above / 0.7 : -above / 0.3;
  float soft = 1.3 * uGrid.y / uResolution.y / 0.7;
  float inside = smoothstep(0.0, soft, level - up);
  float high = min(up / level, 1.0);
  tone = inside * (0.06 + 0.98 * pow(high, 1.25)) * (above > 0.0 ? 1.0 : 0.42);
  float behind = swell * uShape.y * (0.4 + 0.9 * noise(vec2(band * 1.1 + 30.0, t * 0.35)));
  tone = max(tone, (0.32 - 0.24 * uView.w) * smoothstep(0.0, soft, behind - up) * (0.4 + 0.6 * min(up / behind, 1.0)) * (above > 0.0 ? 1.0 : 0.4));
  tone += uLamp.y * 0.2 * inside * pow(high, 8.0);
  tone *= max(0.0, 1.0 + lampWay.x * p.x / wide * 1.6);
  crest = inside * smoothstep(1.0 - uShape.z, 1.0, high) * step(0.01, uShape.z);
  tone *= air;
  tone += 0.6 * dot(slope, lampWay) * step(0.05, tone);
}`;

/** Draws the marks over a wall of sound, or nothing without WebGL2. */
export const createFlat = (canvas: HTMLCanvasElement) => pulliRelief(canvas, surface);
