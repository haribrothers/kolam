// Draped silk: long folds that bend, gather close and open out again, with smaller ones across. The
// light comes from one side, a fold throws its shade on the next, and broad light and shade over the
// whole make it one picture from far.
import { pulliRelief } from "./pulli-relief.engine";
import { planeKit } from "./pulli-relief-plane.engine";

const surface = `${planeKit}
float heightAt(vec2 q) {
  float t = uTime * 0.09;
  q = turned(-0.75) * q * 2.3;
  vec2 w = q + 0.5 * vec2(noise(q * 0.9 + t), noise(q * 0.9 + 9.0 - t));
  float open = noise(w * 0.75 + vec2(4.0 - t, 2.0));
  float a = w.x * 6.5 + 1.7 * sin(w.y * 1.3 + t * 2.0) + 4.0 * open;
  float b = w.x * 3.4 + w.y * 4.4 + 1.8 * sin(w.x * 1.7 - t * 1.6) + 2.0 * open;
  float fold = 0.5 + 0.5 * sin(a + 0.7 * sin(a + 0.6));
  float over = 0.5 + 0.5 * sin(b + 0.6 * sin(b));
  return 0.42 * fold * (0.35 + 0.9 * open) + 0.22 * over * (1.25 - open) + 0.2 * noise(w * 1.4)
    + uShape.w * (0.05 * fold * sin(a * 3.0 + b) + 0.03 * noise(w * vec2(15.0, 5.0)));
}
void look() {
  vec2 q = turned(-uMove.x) * lie() / size + vec2(uMove.y, 0) + seed;
  float h = heightAt(q);
  vec3 n = normalize(vec3(-0.95 * dipAt(q, h), 1));
  vec3 lamp = normalize(vec3(lampWay, 0.62));
  float lit = max(dot(n, lamp), 0.0);
  float shade = 0.0;
  vec2 way = turned(-uMove.x) * lampWay;
  for (float i = 1.0; i < 6.0; i++)
    shade = max(shade, (heightAt(q + way * i * 0.055) - h) * uShape.y - i * 0.026);
  shade = smoothstep(0.0, 0.2, shade);
  float sheen = pow(max(dot(n, normalize(lamp + vec3(0, 0, 0.7))), 0.0), 9.0);
  tone = (0.06 + 0.8 * pow(lit, 1.7) + uLamp.y * (0.22 * sheen + 0.5 * gleam(n, lamp))) * (1.0 - 0.66 * shade) * (0.55 + 0.85 * broad(q));
  crest = smoothstep(1.02 - 0.75 * uShape.z, 1.2 - 0.6 * uShape.z, h + 0.25 * lit) * (1.0 - shade);
  settle(h);
}`;

/** Draws the marks over cloth, or nothing without WebGL2. */
export const createCloth = (canvas: HTMLCanvasElement) => pulliRelief(canvas, surface);
