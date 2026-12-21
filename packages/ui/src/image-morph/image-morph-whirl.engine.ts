// The old image twists round the middle into the new one, which unwinds out of the same turn.
import { morphPainter } from "./image-morph.engine";

const fragment = `
mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void main() {
  vec2 p = uv();
  float wide = uSize.x / uSize.y;
  vec2 a = (p - 0.5) * vec2(wide, 1.0);
  float r = length(a);
  float pull = (1.0 - smoothstep(0.0, 0.5 * length(vec2(wide, 1.0)), r)) * uStrength * 5.0 * uWay;
  float t = uDone;
  vec2 from = turn(pull * t) * a / vec2(wide, 1.0) + 0.5;
  vec2 to = turn(-pull * (1.0 - t)) * a / vec2(wide, 1.0) + 0.5;
  // The new image comes in along the arms of a spiral.
  float arm = fract(atan(a.y, a.x) / 6.2832 * 2.0 + r * uScale * 0.8 + uSeed * 0.1);
  float shown = smoothstep(arm * 0.45 - 0.08, arm * 0.45 + 0.08, t * 1.55 - 0.3);
  o = mix(split(uFrom, from, (from - p) * 0.08), split(uTo, to, (to - p) * 0.08), shown);
}`;

/** Draws the whirl, or nothing without WebGL2. */
export const createWhirl = morphPainter(fragment);
