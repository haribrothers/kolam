// The old image runs and smears along soft currents, bending most half way, while the new one
// gathers out of the same currents. Each place turns at its own moment, so it never cross-fades.
import { morphPainter } from "./image-morph.engine";

const fragment = `
void main() {
  vec2 p = uv();
  vec2 q = vec2(p.x * uSize.x / uSize.y, p.y) * uScale + uSeed * 0.37;
  vec2 flow = vec2(cloud(q), cloud(q + vec2(5.2, 1.3))) - 0.5;
  float n = cloud(q * 0.7 + flow * 1.6 + 9.1);
  float t = uDone;
  vec2 run = (flow * 0.2 + vec2(0.0, 0.1 * n)) * sin(3.14159 * t) * uStrength;
  float turn = smoothstep(n * 0.8, n * 0.8 + 0.2, t * 1.2);
  vec4 a = vec4(0), b = vec4(0);
  // Smeared along the current: a few reads along the way it runs.
  for (float i = 0.0; i < 3.0; i++) {
    float k = 0.55 + 0.45 * i;
    a += split(uFrom, p, -run * k * (0.7 + turn)) / 3.0;
    b += split(uTo, p, run * k * (1.7 - turn)) / 3.0;
  }
  o = mix(a, b, turn);
}`;

/** Draws the melt, or nothing without WebGL2. */
export const createMelt = morphPainter(fragment);
