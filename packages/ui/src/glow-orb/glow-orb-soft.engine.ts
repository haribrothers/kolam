// A drop that holds a cloud: one pale wave of it crosses between a light sky and a deep pool.
import { orbPainter } from "./glow-orb.engine";

const soft = `
uniform float uCurrents;
float smoke(vec2 p) {
  return 0.64 * soft(p, 1) + 0.27 * soft(p * 2.1 + 3.7, 2) + 0.09 * soft(p * 4.3 + 1.9, 3);
}
void main() {
  vec2 q = ball(at());
  float t = uTime * 0.55;
  float r = length(q);
  float a = atan(q.y, q.x);
  vec2 h = hand();
  float near = min(uPointer.z, 2.0) * smoothstep(1.7, 0.9, length(h));
  float breath = 0.02 * sin(uTime * 0.9) + 0.05 * uMood.y * uLevel;
  float edge = 0.94 + breath + 0.03 * sin(2.0 * a + t) + 0.02 * sin(3.0 * a - t * 1.3 + 1.0);
  edge += uMood.w * uLevel * (0.035 * sin(5.0 * a + uTime * 4.0) + 0.02 * sin(9.0 * a - uTime * 5.0));
  edge += uMood.z * 0.02 * sin(3.0 * a - uTurn * 3.0);
  vec2 from = normalize(q + 1e-4) * edge - h;
  edge -= 0.2 * near * exp(-dot(from, from) * 7.0);
  float shake = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float d = distance(q, ball(uWaves[i].xy)) - uWaves[i].z * 1.5;
    shake += sin(d * 9.0) * exp(-d * d * 7.0) * exp(-uWaves[i].z * 1.1);
  }
  edge *= (1.0 + 0.045 * shake) * mix(0.55, 1.0, uOpen);
  float in1 = smoothstep(1.0, -1.0, (r - edge) / dot1() / 1.3);
  if (in1 <= 0.0) { o = vec4(0); return; }
  vec2 p = q / edge;
  vec2 away = p - h;
  p -= away * 0.75 * near * exp(-dot(away, away) * 5.0);
  p += 0.12 * shake * normalize(p + 1e-4);
  float far = uCurrents;
  float n = smoke(p * 1.35 + vec2(t * 0.35, -t * 0.2)) - 0.5;
  float m = smoke(p * 2.3 + vec2(-t * 0.5, t * 0.3) + 2.2 * n * far + 7.0) - 0.5;
  // The line the wave follows from side to side.
  float line = 0.02 + far * (0.17 * sin(p.x * 2.1 + t * 1.1) + 0.09 * sin(p.x * 3.9 - t * 0.8 + 1.7));
  line += uMood.z * 0.34 * sin(p.x * 3.3 - uTurn * 1.7) * (1.0 - 0.5 * p.x * p.x);
  line += uMood.w * uLevel * 0.13 * sin(p.x * 7.5 - uTime * 3.6);
  line += uMood.y * uLevel * 0.06 * sin(p.x * 4.0 + uTime * 2.0);
  float d = p.y - line + 0.8 * n * (0.4 + 0.6 * far) + 0.2 * m;
  vec3 deep = uColors[0], sky = uColors[1], pale = mix(uColors[2], vec3(1), 0.78);
  float up = smoothstep(-0.24, 0.2, d);
  // The pool keeps its colour as it falls toward black.
  float lit1 = exp(min(d, 0.0) * 3.4);
  vec3 c = pow(deep, vec3(1.0 + 1.1 * (1.0 - lit1))) * mix(0.1, 0.95, lit1);
  vec3 air = mix(sky, vec3(1), 0.05 + 0.3 * smoothstep(0.8, 0.1, d)) * (0.84 + 0.5 * m);
  c = mix(c, air, up);
  float crest = exp(-pow(abs(d - 0.06) / (d > 0.06 ? 0.2 : 0.17), 1.6));
  c = mix(c, pale, clamp(crest * (0.82 + 1.1 * m), 0.0, 0.94));
  // Light from above, and a thin paler rim.
  float at1 = r / edge;
  c *= 1.0 - 0.22 * at1 * at1 * smoothstep(0.3, -0.9, p.y);
  c = mix(c, mix(sky, vec3(1), 0.65), 0.6 * pow(at1, 16.0) * (0.5 + 0.5 * p.y));
  c *= 1.0 + 0.14 * uMood.y * uLevel;
  // On a dark ground its own glow would burn out the sky.
  o = vec4(c * mix(1.0, 0.78, uDark), 1) * in1 * uOpen;
}`;

/** Draws the soft style, or nothing without WebGL2. */
export const createSoft = orbPainter(soft, ({ currents }) => ({ uCurrents: currents }));
