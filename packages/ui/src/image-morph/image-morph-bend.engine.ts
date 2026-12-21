// One tall, wavy edge of thick glass that the hand pulls across. Within a fifth of the width on
// either side the slides stretch, curl and grow toward it, with upright streaks of light along it;
// farther off they stay sharp and still.
import { morphPainter } from "./image-morph.engine";

const fragment = `
void main() {
  vec2 p = uv();
  float edge = uWay > 0.0 ? 1.0 - uDone : uDone;
  float wave = (0.6 * sin(p.y * 6.5 + uTime * 1.6 + uSeed) + 0.4 * sin(p.y * 13.0 * uScale / 1.5 - uTime * 2.2)) * 0.016 * uStrength;
  float x = p.x - edge - wave;
  float u = clamp(abs(x) / 0.2, 0.0, 1.0);
  float near = 1.0 - u * u * (3.0 - 2.0 * u);
  float grow = near * near * 0.62 * min(uStrength, 1.6);
  // Drawn in toward the edge, taller near it, and curling where it bends.
  vec2 q = vec2(edge + wave + x * (1.0 - grow), 0.5 + (p.y - 0.5) * (1.0 - grow * 0.22) + near * wave * 2.5);
  vec2 d = q - p;
  vec4 c = (uWay > 0.0) == (x > 0.0) ? split(uTo, p, d) : split(uFrom, p, d);
  float px = abs(x) * uSize.x;
  float streaks = near * near * near * (0.5 + 0.5 * sin(px * 0.11 + 6.0 * noise(vec2(p.y * 1.5, uTime * 0.4))));
  float rim = exp(-px / 2.5) + 0.5 * exp(-abs(px - 14.0) / 3.0);
  c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - clamp((streaks * 0.4 + rim * 0.9) * uShine, 0.0, 1.0));
  o = c * step(0.0005, uDone) + (1.0 - step(0.0005, uDone)) * texture(uFrom, p);
}`;

/** Draws the edge of glass, or nothing without WebGL2. */
export const createBend = morphPainter(fragment, true);
