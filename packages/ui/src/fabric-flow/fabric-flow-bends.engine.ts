// Ribbons of light in large arcs, like long exposures of a lamp swung round. Each is thin and bright
// along its outer edge and fades to black again on its other side.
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
    // Every arc is part of a circle far larger than the box, so it runs from one side of it to
    // another. "way" points from that circle's middle to the middle of the arc.
    float way = 4.45 + 2.2 * i + 0.4 * (own - 0.5) + 0.1 * sin(t * 0.8 + i * 2.0);
    vec2 to = vec2(cos(way), sin(way));
    float r = (1.0 + 0.3 * own) / curl;
    float lie = 0.16 - 0.06 * i;
    vec2 v = c + to * (r - lie);
    float a = atan(dot(v, vec2(-to.y, to.x)), dot(v, to)) * curl;
    float d = length(v) - r - 0.05 * sin(a * 2.1 + t + i) - 0.03 * uRibbon.w * sin(a * 4.7 - t * 1.4 + i * 3.0);
    d -= pull * 0.35 * (length(h + to * (r - lie)) - r);
    for (int w = 0; w < 3; w++) if (uWaves[w].z > 0.0) {
      vec2 hit = about * (uWaves[w].xy - mid) / uScale + to * (r - lie);
      float run = abs(a - atan(dot(hit, vec2(-to.y, to.x)), dot(hit, to)) * curl) - uWaves[w].z * 0.8;
      d += 0.1 * exp(-run * run * 30.0 - uWaves[w].z * 0.6) * smoothstep(0.0, 0.2, uWaves[w].z);
    }
    // Where it is thickest it comes apart into two folds, which meet again further on.
    float open = 0.5 + 0.5 * sin(a * 2.2 - t * 0.8 + own * 20.0);
    float width = uRibbon.x * (0.1 + 0.05 * open);
    float split = uRibbon.x * (0.02 + 0.15 * uRibbon.w * open * open);
    // Both folds end in black on their inner side too, so a ribbon never fills in to a hill.
    vec2 in2 = clamp(-vec2(d, d + split) / width, 0.0, 1.0);
    vec2 body2 = (1.0 - in2) * (1.0 - in2) * smoothstep(vec2(1.2 / uResolution.y), vec2(-1.2 / uResolution.y), vec2(d, d + split));
    float edge = exp(-abs(d) / 0.004) + 0.22 * exp(-abs(d + split) / 0.008);
    float along = 0.55 + 0.45 * sin(a * 1.9 + own * 11.0 + t * 0.6 + 0.9);
    along = mix(0.35, 1.0, along) * smoothstep(0.0, 0.5, uOpen * 2.6 - 0.2 * i - 0.6 * (a + 1.2)) * (1.0 + 0.8 * pull);
    float body = (0.62 * body2.x + 0.55 * body2.y + 0.4 * edge) * along;
    sum += share(i, uRibbon.y) * body;
    most += body;
    white += edge * along * along * 0.45;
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
