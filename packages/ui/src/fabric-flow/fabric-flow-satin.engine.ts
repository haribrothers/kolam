// A land of cloth: a sheet of points that runs out to the horizon, each lifted to the height of the
// dune it is on. Near dunes hide the far ones.
import { clothPainter, radians } from "./fabric-flow.engine";

// uDune: height, size, shape, swell. uForm: turbulence, relief, haze, shine. uEye: how high it is,
// how near, how far it rolls, how far it turns to the pointer. uLamp: the light's angle.
const land = `
uniform vec4 uDune, uForm, uEye;
out vec3 vPlace, vFace;
out vec2 vFar;
float dunes(vec2 p) {
  float t = uTime * 0.12;
  vec2 q = 1.35 * p / (uDune.y * uScale) + uSeed * 1.7;
  q += uForm.x * vec2(0.9 * sin(q.y * 0.9 + t), 0.7 * sin(q.x * 1.15 - t * 0.8 + 1.4 * sin(q.y * 0.6)));
  float a = q.y * 2.1 + 1.1 * sin(q.x * 0.75 + t * uDune.w) + uDune.w * t;
  float b = q.x * 1.25 + q.y * 0.5 + 0.9 * sin(q.y * 0.9 - t * uDune.w);
  float s = 0.5 + 0.5 * sin(a + 0.75 * uDune.z * sin(a));
  s = mix(sqrt(s + 0.02), s * s, uDune.z);
  float h = s * (0.62 + 0.38 * sin(b)) + 0.22 * sin(b + 0.8 * a * 0.5);
  h += uForm.y * 0.16 * sin(q.x * 4.3 + 2.0 * sin(q.y * 2.1 + t)) * sin(q.y * 3.1 + 1.6 * sin(q.x * 1.7));
  return h * 0.36 * uDune.x;
}
vec3 under(vec2 s) {
  float z = clamp(uEye.x * uEye.y / max(s.y - 0.34, 0.06), 0.6, 9.0);
  return vec3((s.x - 0.5 * wide()) * z / uEye.y, z, z);
}
float lift(vec2 p) {
  float h = dunes(p) * smoothstep(0.0, 1.0, uOpen * 2.0 - p.y * 0.12);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec3 w = under(uWaves[i].xy);
    float d = distance(p, w.xy) - uWaves[i].z * 2.2;
    h += 0.2 * exp(-d * d * 5.0 - uWaves[i].z * 0.5) * smoothstep(0.0, 0.3, uWaves[i].z) * smoothstep(4.0, 2.6, uWaves[i].z);
  }
  return h;
}
void main() {
  vec2 g = cell();
  float z = 0.3 * pow(50.0, g.y);
  float x = (g.x - 0.5) * (wide() * 1.5 + 0.6) * (z + 0.3) / uEye.y;
  vec2 p = vec2(x, z);
  float e = 0.012 + 0.006 * z;
  float h = lift(p);
  vFace = normalize(vec3(h - lift(p + vec2(e, 0)), e, h - lift(p + vec2(0, e))));
  vec3 w = vec3(p.x, h - uEye.x, p.y);
  float turn = uEye.w * 0.22 * (uPointer.x / wide() - 0.5) * min(uPointer.z, 1.0);
  w.xz = vec2(w.x - turn * (z - 1.5), w.z);
  vec2 s = w.xy * uEye.y / w.z;
  // The land falls away to the sides, so its horizon is a gentle curve.
  s.y += 0.17 - 0.035 * s.x * s.x + uEye.w * 0.06 * (uPointer.y - 0.5) * min(uPointer.z, 1.0);
  s = spin(uEye.z) * s;
  gl_Position = vec4(s.x * 2.0 / wide() * z, s.y * 2.0 * z, z - 0.3, z);
  vPlace = vec3(p.x, h, z);
  vec3 hand = under(uPointer.xy);
  vFar = vec2(smoothstep(1.5, 13.0, z), reach(p - hand.xy, uReach * 2.2 * hand.z) * min(uPointer.z, 1.5));
}`;

const satin = `
uniform vec4 uDune, uForm, uEye;
uniform float uLamp;
in vec3 vPlace, vFace;
in vec2 vFar;
void main() {
  vec3 n = normalize(vFace);
  float turn = uLamp + (uPointer.x / wide() - 0.5) * 1.6 * min(uPointer.z, 1.0);
  vec3 sun = normalize(vec3(sin(turn), 0.42, cos(turn)));
  vec3 eye = normalize(vec3(-vPlace.x, uEye.x - vPlace.y, -vPlace.z));
  float day = dot(n, sun);
  float lit1 = smoothstep(-0.15, 1.0, day);
  float gleam = pow(max(dot(n, normalize(sun + eye)), 0.0), 16.0);
  float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
  float high = clamp(vPlace.y / (0.42 * uDune.x + 0.01), 0.0, 1.0);
  vec3 hue = ramp(0.85 * (1.0 - lit1) + 0.15 * sin(vPlace.x * 0.5 + vPlace.z * 0.4));
  float shade = mix(0.35, 1.0, smoothstep(0.0, 0.6, high));
  vec3 crest = uColors[int(uCount) + 1];
  vec3 far = uColors[int(uCount)];
  float bright = 0.03 + 1.9 * lit1 * lit1 * shade + 0.4 * vFar.y * lit1;
  float hot = uForm.w * (gleam * gleam * 0.9 + 0.3 * gleam + 0.3 * rim) * lit1 * (1.0 + 0.5 * vFar.y);
  float air = 1.0 - exp(-uForm.z * 5.0 * vFar.x * vFar.x);
  float gone = smoothstep(1.0, 0.45, vFar.x);
  if (uDark > 0.5) {
    vec3 c = hue * bright + mix(crest, vec3(1), 0.1 + 0.45 * gleam) * hot;
    o = vec4(mix(c, far * 0.42, air) * gone, 1);
  } else {
    // Pale cloth by day: the slopes turned away are its own colour, the lit ones almost white.
    float tone = 0.62 * smoothstep(0.1, 0.95, dot(n, vec3(-sun.x * 0.5, 0.8, -0.35))) * mix(0.5, 1.0, high) + bright;
    vec3 c = mix(hue * 0.92, mix(hue, vec3(1), 0.88), clamp(tone, 0.0, 1.0));
    c = mix(c, mix(vec3(1), crest, 0.15), min(hot, 1.0));
    o = vec4(mix(c, mix(far, vec3(1), 0.5), air), 1) * gone;
  }
}`;

/** Draws the satin style, or nothing without WebGL2. */
export const createSatin = clothPainter(
  satin,
  (look) => ({
    uDune: [look.height, look.duneSize, look.duneShape, look.swell * 2],
    uForm: [look.turbulence, look.relief, look.haze, look.shine],
    uEye: [look.eyeHeight, look.zoom, radians(look.tilt), look.lean],
    uLamp: radians(look.lightAngle),
  }),
  {
    extra: ({ horizonColor, crestColor }) => [horizonColor, crestColor],
    vertex: land,
    cells: [116, 150],
  },
);
