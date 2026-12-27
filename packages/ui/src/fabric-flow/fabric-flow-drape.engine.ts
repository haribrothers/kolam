// One heavy length of satin hung in the dark, a sheet folded and wound round itself in space. Light
// comes from behind, so its outline glows and its folds fall into shadow.
import { clothPainter } from "./fabric-flow.engine";

// uHang: which way it turns, twist, fold, softness.
const hang = `
uniform vec4 uHang;
out vec3 vPlace, vFace;
out vec2 vOn;
vec3 cloth(vec2 g) {
  float u = g.x * 2.0 - 1.0;
  float v = (g.y - 0.5) * 2.5;
  float t = uTime * 0.2 + uSeed;
  float way = uHang.x == 0.0 ? 1.1 * sin(t * 0.9) : t * uHang.x;
  // Across it the cloth doubles back on itself in an S.
  float a = u * 2.5 * uHang.z;
  float wide1 = 0.54 + 0.1 * sin(v * 1.4 + t * 0.6);
  vec3 p = vec3(wide1 * (0.75 * u + 0.28 * sin(a + 0.6 * sin(v * 1.2 + t * 0.5))), v, 0.22 * cos(a * 1.15 + 0.5 * v));
  // One or two smaller creases run down it.
  float c = u - 0.3 * sin(v * 1.3 + t * 0.4) - 0.1;
  p.z += uHang.z * (0.05 * exp(-c * c * 160.0) - 0.04 * exp(-pow(c + 0.5, 2.0) * 90.0));
  float turn = way + uHang.y * (0.85 * v + 0.35 * sin(v * 1.7 + t * 0.5));
  vec2 hand = (uPointer.xy - vec2(0.5 * wide(), 0.5)) * min(uPointer.z, 1.5);
  turn += hand.x * 0.7;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float d = abs(v - uWaves[i].y + 0.5) - uWaves[i].z * 0.42;
    float w = exp(-d * d * 12.0 - uWaves[i].z * 0.35) * smoothstep(0.0, 0.5, uWaves[i].z) * smoothstep(5.0, 3.0, uWaves[i].z);
    p.z += 0.07 * w * cos(d * 9.0);
    turn += 0.3 * w;
  }
  p.xz = spin(turn) * p.xz * mix(0.15, 1.0, uOpen);
  p.x += 0.07 * sin(v * 1.6 + t * 0.7);
  p.yz = spin(hand.y * 0.25) * p.yz;
  // In a narrow box the cloth is narrower too, so its outline stays in sight.
  float slim = uScale * min(1.0, 1.02 * wide());
  return p * vec3(slim, 1.0, slim);
}
void main() {
  vec2 g = cell();
  vec3 p = cloth(g);
  vec2 e = vec2(0.004, 0);
  vFace = cross(cloth(g + e.xy) - p, cloth(g + e.yx) - p);
  vPlace = p;
  vOn = g;
  float z = 2.6 + p.z;
  gl_Position = vec4(p.x * 5.2 / wide(), -p.y * 5.2, (z - 2.6) * z / 4.0, z);
}`;

const drape = `
uniform vec4 uHang;
uniform float uShine;
in vec3 vPlace, vFace;
in vec2 vOn;
void main() {
  vec3 eye = normalize(vec3(0, 0, -2.6) - vPlace);
  vec3 n = normalize(vFace);
  n *= sign(dot(n, eye) + 1e-5);
  float edge = 1.0 - max(dot(n, eye), 0.0);
  vec2 hand = uPointer.xy - vec2(0.5 * wide(), 0.5);
  float near = min(uPointer.z, 1.5);
  vec3 lamp = normalize(vec3(-0.75, -0.35, -0.25) + vec3(hand, -0.6) * near * 0.8);
  float day = dot(n, lamp);
  float lit1 = smoothstep(mix(0.1, -0.5, uHang.w), mix(0.7, 1.1, uHang.w), day);
  float back = max(dot(n, normalize(vec3(0.9, -0.2, 0.35))), 0.0);
  float gleam = pow(max(dot(n, normalize(lamp + eye)), 0.0), 30.0);
  float rim = pow(edge, mix(5.0, 2.6, uHang.w));
  float touch = reach(vPlace.xy - hand, uReach * 1.4) * near;
  // Deep in, where it folds over itself, hardly any light gets.
  float deep = smoothstep(0.28, -0.22, vPlace.z);
  float light = 0.015 + 0.5 * lit1 * lit1 * deep + 0.1 * back + touch * 0.35 * lit1;
  // The hem is thin, so the light behind it shines through.
  float hem = exp(-min(vOn.x, 1.0 - vOn.x) * 42.0);
  float hot = uShine * (gleam * 0.4 + rim * 0.7 + 0.9 * pow(edge, 9.0) + 0.55 * hem) * (1.0 + touch) ;
  vec3 hue = ramp((uDark > 0.5 ? 0.75 : 0.4) * (1.0 - lit1));
  vec3 pale = mix(hue, vec3(1), 0.62);
  float weave = 1.0 + 0.06 * (soft(vec2(vOn.x * 700.0, vOn.y * 60.0), 2) - 0.5);
  if (uDark > 0.5) o = vec4((mix(hue, pale, lit1) * light + mix(hue, vec3(1), 0.7) * hot) * weave, 1);
  else {
    // Pale cloth by day: its folds are shaded in its own colour.
    float tone = 0.62 * smoothstep(-0.9, 0.9, dot(n, vec3(-0.5, -0.5, -0.5))) + 0.7 * lit1 + 0.35 * back - 0.3 * (1.0 - deep);
    vec3 c = mix(mix(hue, vec3(1), 0.3), mix(hue, vec3(1), 0.86), smoothstep(-0.1, 1.15, tone)) * mix(0.74, 1.0, smoothstep(-0.1, 0.75, tone));
    c = mix(c, hue * 0.55, min(rim * uShine, 1.0) * 0.8);
    o = vec4(c * weave + gleam * uShine * 0.3, 1);
  }
}`;

/** Draws the drape style, or nothing without WebGL2. */
export const createDrape = clothPainter(
  drape,
  (look) => ({
    uHang: [{ forward: 1, back: -1, both: 0 }[look.heading], look.twist, look.fold, look.softness],
    uShine: look.shine * 1.5,
  }),
  { count: 2, vertex: hang, cells: [80, 92], wave: 5 },
);
