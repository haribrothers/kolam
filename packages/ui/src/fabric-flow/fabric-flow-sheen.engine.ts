// Glossy cloth in long folds. Each fold is a thin bright ridge with a satin band on one side of it
// and nothing on the other, so the ground shows between the folds.
import { clothPainter, radians } from "./fabric-flow.engine";

// uFold: how many, depth, ripple, sway. uLook: angle, shine.
const sheen = `
uniform vec4 uFold;
uniform vec2 uLook;
void main() {
  vec2 p = at();
  vec2 mid = vec2(0.5 * wide(), 0.5);
  float hand = reach(p - uPointer.xy, uReach * 1.9) * uPointer.z;
  vec2 c = p - uDrag * hand * 0.9;
  float wrinkle = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float r = length(d) - uWaves[i].z * 0.5;
    wrinkle += sin(r * 70.0 + 5.0 * soft(d * 5.0, 6)) * exp(-r * r * 30.0 - uWaves[i].z * 0.9) * smoothstep(0.0, 0.2, uWaves[i].z);
  }
  c = (c - mid) / uScale;
  vec2 a = vec2(cos(uLook.x), sin(uLook.x));
  vec2 q = vec2(dot(c, a), dot(c, vec2(-a.y, a.x)));
  float t = uTime * 0.16 + uSeed;
  float period = (wide() * abs(a.y) + abs(a.x)) * 0.9 / uFold.x;
  float u = q.y + 0.15 * sin(q.x * 3.1 + 0.9 + 0.35 * sin(t)) + uFold.w * 0.16 * sin(t * 1.7 + q.x * 1.6);
  u = u / period + 0.34 * sin(q.x * 2.1 + t + 1.9 * sin(u * 1.7 - t * 0.6)) + uFold.x * 0.5;
  u += wrinkle * 0.034;
  float px = fwidth(u);
  // One lamp stands high on the right and goes to the pointer.
  vec2 lamp = mix(vec2(wide() * (0.62 + 0.16 * sin(t * 0.9)), 0.3), uPointer.xy, min(uPointer.z, 1.0) * 0.8);
  float pool = 0.26 + 1.15 * reach(p - lamp, 0.62);
  float light = 0.0;
  float hot = 0.0;
  for (float k = -1.0; k < 2.0; k++) {
    float i = floor(u) + k;
    float own = rnd(ivec3(int(i), 3, int(uSeed)));
    float d = u - i - 0.3 - 0.2 * sin(q.x * (1.0 + own) + own * 40.0 + t * 1.2);
    float body = 0.5 + 0.5 * sin(q.x * (1.6 + 1.3 * own) + own * 30.0 - t);
    float back = smoothstep(-0.03 - px, 0.0, d);
    float w = (0.2 + 0.1 * body) * mix(1.6, 1.0, min(uFold.y, 1.0)) / max(uFold.y, 1.0);
    float thread = 1.0 + uFold.z * (soft(vec2(q.x * 2.0 + i * 9.0, d * 34.0), 2) + soft(vec2(q.x * 5.0, d * 90.0), 4) - 1.0);
    float band = 0.5 * exp(-d / w * 0.9 - 0.3 * d * d / w / w) + 0.6 * exp(-pow((d - w) / w / 0.55, 2.0)) * (0.3 + 0.7 * body);
    band *= smoothstep(3.4 * w, 1.2 * w, d);
    float ridge = exp(-abs(d) / (0.012 + px * 0.6));
    light += (band * thread + ridge * 0.9) * back * (0.5 + 0.5 * body);
    hot += ridge * back * (0.25 + 0.75 * body) + 0.2 * band * band * thread * back;
  }
  light *= pool * uOpen;
  hot *= uLook.y * (pool * pool * 0.9 + hand * 1.4);
  vec3 hue = ramp(0.5 + 0.5 * sin(u * 0.9 + q.x * 1.1 + t * 0.5));
  lit(hue, light, uColors[int(uCount)] * hot);
}`;

/** Draws the sheen style, or nothing without WebGL2. */
export const createSheen = clothPainter(
  sheen,
  (look) => ({
    uFold: [look.foldCount, look.depth, look.ripple, look.sway],
    uLook: [radians(look.angle), look.shine],
  }),
  { extra: ({ shineColor }) => [shineColor] },
);
