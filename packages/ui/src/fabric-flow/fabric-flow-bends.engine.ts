// Broad ribbons of light in large arcs, like long exposures of a lamp swung round. Each is thin and
// bright along its outer edge and fades slowly toward its inside.
import { clothPainter, radians } from "./fabric-flow.engine";

// uRibbon: width, count, bend, detail. uAim: angle, lean, turn.
const bends = `
uniform vec4 uRibbon;
uniform vec3 uAim;
void main() {
  vec2 mid = vec2(0.5 * wide(), 0.5);
  vec2 p = at() - mid;
  vec2 hand = uPointer.xy - mid;
  float near = min(uPointer.z, 1.5);
  float pull = reach(p - hand, uReach * 2.4) * near;
  mat2 about = spin(uAim.x + uTime * uAim.z * 0.1);
  vec2 c = about * (p - hand * 0.06 * uAim.y * near) / uScale;
  vec2 h = about * hand / uScale;
  float t = uTime * 0.2 + uSeed;
  vec3 sum = vec3(0);
  float most = 0.0;
  float white = 0.0;
  float curl = max(uRibbon.z, 0.15);
  for (float i = 0.0; i < uRibbon.y; i++) {
    float own = rnd(ivec3(int(i), 5, int(uSeed)));
    // Every arc is part of a large circle whose middle is far off the box, so it never closes.
    // "way" points from that middle to the middle of the arc.
    float way = 4.05 + 0.75 * sin(i * 2.4) + 0.3 * (own - 0.5) + 0.1 * sin(t * 0.8 + i * 2.0);
    vec2 to = vec2(cos(way), sin(way));
    float r = (0.95 + 0.25 * own) / curl;
    float lie = 0.26 * i - 0.28;
    vec2 v = c + to * (r + lie);
    float a = atan(dot(v, vec2(-to.y, to.x)), dot(v, to)) * curl;
    float d = length(v) - r - 0.06 * sin(a * 2.1 + t + i) - 0.035 * uRibbon.w * sin(a * 4.7 - t * 1.4 + i * 3.0);
    d -= pull * 0.35 * (length(h + to * (r + lie)) - r);
    for (int w = 0; w < 3; w++) if (uWaves[w].z > 0.0) {
      vec2 hit = about * (uWaves[w].xy - mid) / uScale + to * (r + lie);
      float run = abs(a - atan(dot(hit, vec2(-to.y, to.x)), dot(hit, to)) * curl) - uWaves[w].z * 0.8;
      d += 0.1 * exp(-run * run * 30.0 - uWaves[w].z * 0.6) * smoothstep(0.0, 0.2, uWaves[w].z);
    }
    float width = uRibbon.x * (0.13 + 0.08 * sin(a * 1.7 + t * 1.1 + own * 9.0));
    // The second fold leaves the first and comes back to it.
    float split = uRibbon.w * 0.3 * pow(0.5 + 0.5 * sin(a * 1.6 - t * 0.8 + own * 20.0), 2.0);
    float px = 1.2 / uResolution.y;
    float one = smoothstep(px, -px, d) * exp(min(d, 0.0) / width);
    float two = smoothstep(0.012, -0.02, d + split) * exp(min(d + split, 0.0) / width / 0.7);
    float edge = exp(-abs(d) / 0.004) + 0.25 * exp(-abs(d + split + 0.01) / 0.014);
    float along = exp(-pow((a + 0.25 * sin(t * 0.7 + i)) * 1.25, 2.0));
    along *= smoothstep(0.0, 0.6, uOpen * 1.9 - 0.2 * i - 0.5 * abs(a - 0.6)) * (1.0 + 0.8 * pull);
    float body = (0.5 * one + 0.3 * two * one + 0.35 * edge) * along;
    sum += share(i, uRibbon.y) * body;
    most += body;
    white += edge * along * along * 0.4;
  }
  // Where two arcs cross the light adds up, though never to a white patch.
  float light = most / (1.0 + 0.45 * most);
  lit(sum / max(most, 1e-3), light * 1.1, vec3(white));
}`;

/** Draws the bends style, or nothing without WebGL2. */
export const createBends = clothPainter(
  bends,
  (look) => ({
    uRibbon: [look.ribbonWidth, look.ribbonCount, look.bend, look.detail],
    uAim: [radians(look.angle), look.lean, look.turn],
  }),
  { count: 5 },
);
