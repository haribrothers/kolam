// The new image pushes the old one across, behind an edge that wavers as it goes.
import { morphPainter } from "./image-morph.engine";

const fragment = `
void main() {
  vec2 p = uv();
  float x = uWay > 0.0 ? 1.0 - p.x : p.x;
  float waver = (cloud(vec2(p.y * uScale * 2.5, uTime * 0.7) + uSeed) - 0.5) * 0.2 * uStrength;
  float edge = uDone * 1.3 - 0.15 + waver;
  float s = x - edge;
  float near = exp(-s * s * 90.0);
  // Both are pushed the same way: the new one in from the side, the old one out ahead of it.
  vec2 push = vec2(uWay, 0.0);
  vec4 c = s > 0.0
    ? split(uFrom, p, push * (uDone * 0.18 + near * 0.05 * uStrength))
    : split(uTo, p, push * ((1.0 - uDone) * -0.18 + near * 0.05 * uStrength));
  c.rgb += exp(-abs(s) * uSize.x * 0.25) * 0.5 * c.a * step(0.001, uDone) * step(uDone, 0.999);
  o = c;
}`;

/** Draws the wipe, or nothing without WebGL2. */
export const createWipe = morphPainter(fragment);
