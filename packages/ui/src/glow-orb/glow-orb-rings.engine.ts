// Thin rings of light round an empty middle, lit one after another.
import { ringLight, ringUniforms } from "../../lib/ring-light/ring-light";
import { orbPainter } from "./glow-orb.engine";

const rings = `${ringLight}
void main() {
  vec2 q = ball(at()) / mix(0.45, 1.0, uOpen);
  float loud = (uMood.y + uMood.w) * uLevel;
  float a = atan(q.y, q.x);
  // A voice swells the rings as it speaks, and warps them.
  q /= 1.0 + 0.1 * uMood.y * uLevel + uMood.w * uLevel * (0.06 * sin(uTime * 5.0) + 0.035 * sin(4.0 * a + uTime * 4.0));
  float hot;
  vec3 c = rings(q, hand(), min(uPointer.z, 2.0), dot1(), hot);
  lit(c * (1.0 + 0.5 * loud) * uOpen, hot * (1.0 + 0.5 * loud) * uOpen);
}`;

/** Draws the rings style, or nothing without WebGL2. */
export const createRings = orbPainter(rings, (look, { beat, turn }, { waves }) =>
  ringUniforms(
    look,
    beat,
    waves.map(({ age }) => age),
    turn * 0.12 - 0.07,
  ),
);
