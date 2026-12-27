// Clouds, lit where they thin out toward the lamp. A mark near an edge shows or not by a number of
// its own, so the edges break into loose dots.
import { pulliRelief } from "./pulli-relief.engine";
import { lieKit } from "./pulli-relief-plane.engine";

const surface = `${lieKit}float cloudAt(vec2 q) {
  float t = uTime * 0.05;
  vec2 w = q * 1.25 + vec2(t, 0);
  w += 0.7 * vec2(noise(w * 1.3 + t), noise(w * 1.3 + 5.0 - t));
  float c = 0.55 * noise(w * 1.4 + 2.0) + 0.27 * noise(w * 3.1 - t) + 0.12 * noise(w * 6.7 + t * 2.0);
  c += uShape.w * 0.14 * (noise(w * 13.0 + t * 3.0) - 0.3);
  return c;
}
void look() {
  vec2 q = turned(-uMove.x) * lie() / size + vec2(uMove.y, 0) + seed;
  float thick = cloudAt(q) + (uMore.x - 1.0) * 0.25;
  float toward = cloudAt(q + turned(-uMove.x) * lampWay * 0.13) + (uMore.x - 1.0) * 0.25;
  float body = smoothstep(0.36, 0.36 + 0.28 * (0.4 + uView.w), thick + dot(slope, lampWay) * 0.06);
  tone = body * clamp(0.5 + (thick - toward) * 4.2 * uShape.y, 0.1, 1.0) + body * uLamp.y * 0.35 * smoothstep(0.03, 0.14, thick - toward);
  crest = smoothstep(0.1 - 0.1 * uShape.z, 0.16, thick - toward) * uShape.z * body;
  tone = max(tone, body * 0.16);
  tone *= air;
  if (uShading == 0) tone *= smoothstep(odd * 0.45 - 0.04, odd * 0.45 + 0.04, tone);
  tone += 0.6 * dot(slope, lampWay) * step(0.05, tone);
}`;

/** Draws the marks over clouds, or nothing without WebGL2. */
export const createCloud = (canvas: HTMLCanvasElement) => pulliRelief(canvas, surface);
