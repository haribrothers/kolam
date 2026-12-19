// A pond: drops fall here and there, and the rings each one sends out cross the others'. One part of
// the water mirrors the sky, so the rest stays dark.
import { pulliRelief } from "./pulli-relief.engine";
import { planeKit } from "./pulli-relief-plane.engine";

const surface = `${planeKit}
float heightAt(vec2 q) {
  float h = 0.0;
  for (float i = 0.0; i < 9.0; i++) {
    float turn = uTime / 9.0 + i / 9.0 + 0.04 * sin(i * 5.0);
    float age = fract(turn) * 9.0;
    vec2 at = vec2(hash(vec2(i, floor(turn) + uMore.z)), hash(vec2(floor(turn) - uMore.z, i + 3.0))) - 0.5;
    float x = length(q - at * vec2(2.3, 1.3)) - 0.02 - 0.15 * age;
    float front = x < 0.0 ? x * 5.0 : x * 22.0;
    h += sin(x * 58.0) * exp(-front * front) * smoothstep(0.0, 0.5, age) * exp(-age * 0.22) * (1.0 - smoothstep(7.0, 9.0, age));
  }
  return h * 0.052 + 0.16 * noise(q * vec2(1.6, 4.0) + uTime * 0.1) + uShape.w * 0.03 * noise(q * vec2(7.0, 13.0) + uTime * 0.3);
}
void look() {
  vec2 q = turned(-uMove.x) * lie() / size + vec2(uMove.y, 0);
  float h = heightAt(q);
  vec3 n = normalize(vec3(-0.55 * dipAt(q, h), 1));
  vec3 lamp = normalize(vec3(lampWay, 0.42));
  float lit = max(dot(n, lamp), 0.0);
  vec2 pool = p - vec2(-0.25, 0.12);
  float mirror = exp(-dot(pool, pool) * 1.7);
  tone = smoothstep(0.1, 1.0, lit) * (0.06 + 1.25 * mirror * (0.4 + 0.9 * broad(q))) + uLamp.y * 0.7 * gleam(n, lamp) * (0.4 + mirror);
  crest = smoothstep(0.75 - 0.5 * uShape.z, 1.0, lit) * step(0.01, uShape.z) * mirror;
  settle(h);
}`;

/** Draws the marks over a pond, or nothing without WebGL2. */
export const createPond = (canvas: HTMLCanvasElement) => pulliRelief(canvas, surface);
