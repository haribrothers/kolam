// A heading that bends like glass. A lens under the pointer swells, draws in or turns its letters,
// with thin fringes of colour on their edges; a click sends a ring through the word.
import { ripplePainter } from "./image-ripple.engine";

// uLens: where the glass is, in px, how much it is there and how wide it is. uWarp: the slow bend
// at rest in px and its length, the kind of lens, and how bright the letters' edges get.
const fragment = `
uniform vec4 uLens, uWarp;
uniform vec3 uRings[3];
uniform float uStrength;
void main() {
  vec2 p = here();
  vec2 a = p - uLens.xy;
  float r = length(a);
  float f = smoothstep(1.0, 0.0, r / uLens.w) * uLens.z * uStrength;
  // A ball of glass: the letters under it swell to twice their size and round off, and those at
  // its rim melt down a little. A pinch draws them in; a swirl turns them.
  float k = f * f * (3.0 - 2.0 * f);
  vec2 d = uWarp.z < 0.5 ? a * 0.62 * k + vec2(0.0, 10.0 * k * (1.0 - k) * uStrength)
    : uWarp.z < 1.5 ? -a * 0.6 * k
    : a - mat2(cos(2.2 * k), sin(2.2 * k), -sin(2.2 * k), cos(2.2 * k)) * a;
  float w = 6.2832 / uWarp.y;
  d += uWarp.x * vec2(sin(p.y * w + uTime * 0.9), sin(p.x * w * 0.7 + uTime * 0.7 + 1.3));
  for (int i = 0; i < 3; i++) if (uRings[i].z > 0.0) {
    vec2 b = p - uRings[i].xy;
    float g = length(b) - uRings[i].z * 380.0;
    // A wide swell, so the letters it passes bow rather than shiver.
    d += b / max(length(b), 1.0) * 44.0 * uStrength * exp(-g * g / 3200.0) * (1.0 - uRings[i].z / 1.4);
  }
  vec4 c = bent(p, d);
  float edge = clamp(length(vec2(dFdx(c.a), dFdy(c.a))) * 1.5, 0.0, 1.0);
  c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - edge * uWarp.w * (0.25 + f) * c.a);
  o = c;
}`;

interface Glass {
  x: number;
  y: number;
  near: number;
  age: number;
  rings: { x: number; y: number; age: number }[];
}

/** Draws the bending heading, or nothing without WebGL2. */
export const createText = ripplePainter<Glass>({
  fragment,
  start: () => ({ x: 0, y: 0, near: 0, age: 0, rings: [] }),
  advance(glass, { x, y, on, seconds }) {
    glass.age += seconds;
    const ease = 1 - Math.exp(-seconds * 9);
    // It comes in where the pointer is rather than sliding there from where it left.
    const jump = glass.near < 0.02 ? 1 : ease;
    if (on) [glass.x, glass.y] = [glass.x + (x - glass.x) * jump, glass.y + (y - glass.y) * jump];
    glass.near += ((on ? 1 : 0) - glass.near) * (1 - Math.exp(-seconds * 5));
    for (const ring of glass.rings) ring.age += seconds;
    glass.rings = glass.rings.filter(({ age }) => age < 1.4);
  },
  press(glass, { x, y }) {
    glass.rings = [...glass.rings, { x, y, age: 0.001 }].slice(-3);
  },
  values: (glass, { look }) => {
    // The letters bend into place once as it comes in.
    const coming = look.entrance ? Math.max(0, 1 - glass.age / 1.4) ** 2 : 0;
    return {
      uLens: [glass.x, glass.y, glass.near, look.bendSize],
      uWarp: [
        look.warp * 1.6 + coming * 18,
        look.warpSize,
        ["bulge", "pinch", "swirl"].indexOf(look.lens),
        look.edgeLight,
      ],
      uRings: Array.from({ length: 3 }, (_, i) => {
        const ring = glass.rings[i];
        return ring ? [ring.x, ring.y, ring.age] : [0, 0, 0];
      }).flat(),
      uStrength: look.strength,
    };
  },
  busy: (glass, { look }) =>
    look.warp > 0 ||
    glass.near > 0.01 ||
    glass.rings.length > 0 ||
    (look.entrance && glass.age < 1.4),
  detail: () => 1,
});
