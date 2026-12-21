// Rings run out from the middle and carry the new image with them over the old one.
import { morphPainter } from "./image-morph.engine";

const fragment = `
void main() {
  vec2 p = uv();
  float wide = uSize.x / uSize.y;
  vec2 a = (p - 0.5) * vec2(wide, 1.0);
  float r = length(a);
  float front = r - uDone * (length(vec2(wide, 1.0)) * 0.5 + 0.25);
  vec2 way = a / max(r, 1e-3);
  // Rings on both sides of the front, the strongest at it, gone at the end.
  float rings = sin(front * 26.0 * uScale) * exp(-abs(front) * 6.0) * sin(3.14159 * uDone);
  vec2 d = way * rings * 0.035 * uStrength / vec2(wide, 1.0);
  float inside = smoothstep(0.02, -0.02, front + (noise(way * 3.0 + uSeed) - 0.5) * 0.04);
  vec4 c = mix(split(uFrom, p, d), split(uTo, p, d * 0.6 - way * 0.06 * (1.0 - uDone) / vec2(wide, 1.0)), inside);
  c.rgb += max(rings, 0.0) * 0.18 * uStrength * c.a;
  o = c;
}`;

/** Draws the rings, or nothing without WebGL2. */
export const createRipple = morphPainter(fragment);
