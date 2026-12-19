// Thin rings of light round an empty middle, lit one after another.
import { ringLight, ringReach, ringUniforms } from "../../lib/ring-light/ring-light";
import { orbPainter } from "./glow-orb.engine";

const rings = `${ringLight}uniform float uFit;
void main() {
  vec2 q = ball(at()) / (uFit * mix(0.45, 1.0, uOpen));
  float loud = (uMood.y + uMood.w) * uLevel;
  float a = atan(q.y, q.x);
  // A voice swells the rings as it speaks, and warps them.
  q /= 1.0 + 0.1 * uMood.y * uLevel + uMood.w * uLevel * (0.06 * sin(uTime * 5.0) + 0.035 * sin(4.0 * a + uTime * 4.0));
  float hot;
  vec3 c = rings(q, hand() / uFit, min(uPointer.z, 1.5), dot1() / uFit, hot);
  lit(c * (1.0 + 0.5 * loud) * uOpen, hot * (1.0 + 0.5 * loud) * uOpen);
}`;

/** Draws the rings style, or nothing without WebGL2. */
export const createRings = orbPainter(
  rings,
  (look, { beat, roll }, { waves }, { width, height }) => ({
    ...ringUniforms(
      look,
      beat,
      waves.map(({ age }) => age),
      roll,
    ),
    // The rings may run past the top and the foot of a wide box, but never past its sides.
    uFit: Math.min(
      1,
      (0.94 * width) /
        (look.size * Math.min(width, height) * (ringReach(look).reach + 0.16 * look.expansion)),
    ),
  }),
);
