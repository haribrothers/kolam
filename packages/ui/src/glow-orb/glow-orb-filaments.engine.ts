// One silky ribbon of light across the middle of a clear glass ball, bending where it meets the rim.
import { orbPainter } from "./glow-orb.engine";

// uBand: how many, height, waviness, energy. uLine: thickness, spread, taper, scale.
// uGlass: size, or 0 for none, refraction, rim, fringe.
const filaments = `
uniform vec4 uBand, uLine, uGlass;
uniform float uRoll;
float life;
// The neighbour of a colour on the wheel: gold beside red, and a clear blue beside violet.
vec3 beside(vec3 c) { return min(c * (c.r > c.b ? vec3(1.08, 1.6, 0.5) : vec3(0.45, 1.65, 1.08)) + 0.02, 1.0); }
// One side of the ribbon from its inner way, b, to its edge, b + w: sharp there, and fading inward.
float silk(float y, float b, float w, float px, out float edge) {
  float size = max(abs(w), 0.012);
  float s = (y - b) / (w < 0.0 ? -size : size);
  float body = smoothstep(1.0 + px / size, 1.0 - px / size, s) * pow(clamp((s + 0.45) / 1.45, 0.0, 1.0), 2.1);
  edge = exp(-abs(y - b - w) / (0.004 + 0.012 * uLine.x));
  return body;
}
// The ribbon at a place: its light in colour, and how white-hot it is there.
vec4 ribbon(vec2 p) {
  p /= uLine.w;
  float x = p.x, ends = 1.0 - x * x;
  if (ends <= 0.0) return vec4(0);
  vec4 sum = vec4(0);
  float env = pow(ends, 0.35 + 1.1 * uLine.z);
  float px = dot1() / uLine.w, t = uTime * (0.4 + 1.2 * uBand.w);
  float tall = 0.56 * env * uBand.y * life;
  // It turns round itself: at 0 all of it is seen edge-on.
  float flip = cos(2.0 * uRoll + 0.4 * sin(t * 0.31));
  float cross1 = 0.14 * sin(t * 0.23 + 0.6);
  // The way both its sides turn round, never a straight line.
  float way = tall * (0.42 * sin(2.9 * (x - cross1)) + 0.12 * sin(x * 5.0 - t * 0.5));
  way += 0.16 * env * uMood.w * uLevel * sin(x * 8.0 - uTime * 3.2);
  vec3 warm1 = uColors[0], warm2 = mix(uColors[0], uColors[2], 0.85);
  vec3 cool1 = uColors[1], cool2 = beside(uColors[1]);
  for (float i = 0.0; i < 5.0; i++) {
    if (i >= uBand.x) break;
    float part = i * (0.06 + 0.5 * uLine.y);
    float wave = 1.0 + uBand.z * (0.3 * sin(x * 4.6 + i * 1.9 - t * 0.6) + 0.14 * sin(x * 9.0 - i * 2.4 + t));
    wave *= 1.0 - 0.17 * i;
    float up = x - cross1 - 0.3 + 0.35 * part, down = x - cross1 + 0.3 - 0.35 * part;
    float a = tall * flip * wave * exp(-up * up * 3.4);
    float b = -tall * flip * wave * exp(-down * down * 3.4);
    float e1, e2;
    float s1 = silk(p.y, way, a, px, e1), s2 = silk(p.y, way, b, px, e2);
    float fold = 0.82 + 0.18 * sin(x * 7.0 + i * 2.2 + p.y * 9.0 - t * 0.7);
    float share = (i < 0.5 ? 0.62 : 0.3) * fold * smoothstep(0.0, 0.25, env);
    // Gold at the edge, then its own colour, then the third toward one side.
    vec3 warm = mix(mix(warm2, warm1, smoothstep(-0.35, 0.35, up + 0.1 * i)), beside(uColors[0]), 0.75 * smoothstep(0.1, 0.75, up) + 0.15 * e1);
    vec3 cool = mix(cool1, cool2, smoothstep(0.25, -0.5, down) * 0.9);
    sum.rgb += warm * (s1 * share + e1 * 0.4 * env) + cool * (s2 * share + e2 * 0.4 * env);
    sum.a += (e1 + e2) * 0.05 * env;
  }
  // Where it is edge-on it is all light: a long body, thickest where its sides cross.
  float turned = 1.0 - abs(flip);
  float near = exp(-(x - cross1) * (x - cross1) * 14.0);
  float thick = (0.01 + 0.075 * uLine.x * (0.1 + 0.75 * near + turned)) * env * (0.5 + 0.7 * life);
  float d = abs(p.y - way) / max(thick, 1e-3);
  sum.a += exp(-pow(d, 1.7)) * (0.2 + 0.7 * max(near, turned)) * smoothstep(0.0, 0.3, env);
  sum.rgb += mix(cool1, uColors[2], smoothstep(-0.5, 0.5, x - cross1)) * exp(-d * 0.6) * 0.35 * env;
  return sum * (1.35 / (1.0 + 0.16 * uBand.x));
}
void main() {
  vec2 q = ball(at());
  vec2 h = hand();
  float near = min(uPointer.z, 2.0);
  float big = 1.06 * uGlass.x;
  float loud = (uMood.y + uMood.w) * uLevel;
  float hit = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    float d = abs(q.x - ball(uWaves[i].xy).x) - age * 1.3;
    hit += exp(-age * 1.5) * smoothstep(0.0, 0.12, age) * (0.5 + 0.9 * exp(-d * d * 14.0));
  }
  life = (0.62 * uMood.x + (0.5 + 0.75 * uLevel) * (uMood.y + uMood.w) + 0.85 * uMood.z + 0.5 * hit) * mix(0.05, 1.0, uOpen);
  vec2 lean = spin(-0.3 * near * clamp(h.y, -1.0, 1.0) * sign(h.x + 1e-4) * min(abs(h.x) * 2.0, 1.0)) * q;
  // Near the pointer the ribbon is drawn toward it.
  lean.y -= 0.24 * near * clamp(h.y, -1.0, 1.0) * exp(-(q.x - h.x) * (q.x - h.x) * 6.0);
  float r = length(q) / max(big, 1e-3);
  vec4 c;
  float shell = 0.0;
  if (uGlass.x > 0.0) {
    float px = dot1() / big;
    float in1 = smoothstep(1.0 + px, 1.0 - px, r);
    // Toward the rim the glass shows what is further round, squeezed and turned over.
    float bent = smoothstep(0.78, 1.0, r) * uGlass.y;
    c = vec4(0);
    for (int i = 0; i < 3; i++) {
      float part = bent * (1.0 + 0.5 * uGlass.w * (float(i) - 1.0));
      vec2 p = lean / big * (1.0 - 1.35 * part * part);
      p.y *= mix(1.0, 0.3, clamp(part * 1.5, 0.0, 1.0));
      vec4 one = ribbon(p);
      // Each colour is bent a little more than the last, which parts them.
      c.rgb += one.rgb / 3.0 + 0.6 * uGlass.w * (vec3(i == 0, i == 1, i == 2) * one[i] - one.rgb / 3.0);
      c.a += one.a / 3.0;
    }
    // What comes round the rim has lost most of its light.
    c *= in1 * (1.0 - 0.25 * smoothstep(0.1, 0.5, bent));
    float side = pow(abs(q.x) / max(length(q), 1e-4), 3.0);
    shell = uGlass.z * in1 * (exp((r - 1.0) / 0.012) * (0.4 + 1.1 * side) + exp((r - 1.0) / 0.08) * (0.08 + 0.34 * side));
    vec3 tint = mix(uColors[1], uColors[0], smoothstep(-0.5, 0.5, q.x));
    // The rim parts the light into colours of its own.
    tint += uGlass.w * 0.5 * cos(TAU * (vec3(0.0, 0.33, 0.67) + 9.0 * (1.0 - r)));
    c.rgb += max(tint, 0.0) * shell;
    c.a += 0.12 * shell * side;
  } else c = ribbon(lean / 1.06);
  lit(c.rgb * (1.0 + 0.4 * loud + 0.4 * hit), min(c.a, 1.5) * (1.0 + 0.3 * hit));
  o *= smoothstep(0.0, 0.35, uOpen);
}`;

/** Draws the filaments style, or nothing without WebGL2. */
export const createFilaments = orbPainter(filaments, (look, { roll }) => ({
  uRoll: roll,
  uBand: [Math.min(5, look.count), look.height, look.waviness, look.energy],
  uLine: [look.thickness, look.spread, look.taper, look.scale],
  uGlass: [look.glass ? look.glassSize : 0, look.refraction, look.rim, look.fringe],
}));
