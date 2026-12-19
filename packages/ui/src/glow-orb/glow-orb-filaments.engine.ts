// One silky ribbon of light across the middle of a clear glass ball, bending where it meets the rim.
import { orbPainter } from "./glow-orb.engine";

// uBand: how many, height, waviness, energy. uLine: thickness, spread, taper, scale.
// uGlass: size, or 0 for none, refraction, rim, fringe.
const filaments = `
uniform vec4 uBand, uLine, uGlass;
float life;
// The ribbons at a place: the light of each colour, and how white-hot it is there.
vec4 ribbon(vec2 p) {
  p /= uLine.w;
  vec4 sum = vec4(0);
  float half1 = 0.86;
  float x = p.x / half1;
  float ends = 1.0 - x * x;
  if (ends <= 0.0) return sum;
  float env = pow(ends, 0.8 + 1.8 * uLine.z);
  float px = dot1() / uLine.w;
  for (float i = 0.0; i < 5.0; i++) {
    if (i >= uBand.x) break;
    float k = i - 0.5 * (uBand.x - 1.0);
    float part = k * (0.25 + 1.1 * uLine.y);
    float turn = uTurn * 0.7 + uTime * (0.16 + 0.04 * i) * (0.3 + 1.4 * uBand.w);
    float waves = 1.9 + 2.6 * uBand.z;
    float wave = sin(p.x * waves + part * 0.55 - turn * 0.5) * cos(turn * 0.6 + part * 0.5);
    wave += 0.35 * uBand.w * sin(p.x * waves * 1.9 - turn + part);
    // A voice of its own ripples it; one it listens to only opens it.
    wave += 0.45 * uMood.w * uLevel * sin(p.x * waves * 3.1 - uTime * 3.0 + part * 2.0);
    // Its two edges: where they cross, the ribbon is seen edge-on.
    float tall = env * 0.95 * uBand.y * life * (1.0 - 0.16 * abs(k));
    float a = tall * (wave + 0.1 * k);
    float b = tall * 0.16 * sin(p.x * 2.6 + turn * 0.8 + part);
    float w = a - b;
    float s = (p.y - b) / (abs(w) < 1e-3 ? (w < 0.0 ? -1e-3 : 1e-3) : w);
    float crisp = px / max(abs(w), px);
    float body = smoothstep(1.0 + crisp, 1.0 - crisp, s) * smoothstep(-crisp, crisp, s);
    float silk = pow(clamp(s, 0.0, 1.0), 1.25) * (0.8 + 0.2 * sin(s * 5.0 + p.x * 6.0 + turn));
    float thin = min(0.055 / max(abs(w), 0.02), 2.6);
    float line = exp(-abs(p.y - a) / (0.0035 + 0.012 * uLine.x)) * env * (0.35 + 0.9 * uLine.x);
    vec3 warm = mix(uColors[0], uColors[2], clamp(0.5 + 0.35 * k + 0.35 * x, 0.0, 1.0));
    vec3 cool = mix(uColors[1], uColors[2], clamp(0.2 + 0.3 * k - 0.2 * x, 0.0, 1.0));
    vec3 hue = mix(cool, warm, smoothstep(-0.09, 0.09, w));
    float light = body * silk * (0.7 + 0.6 * thin) * smoothstep(0.0, 0.2, env) + line * 0.75;
    sum.rgb += hue * light;
    sum.a += body * silk * max(thin - 0.8, 0.0) * 0.6 * env + line * 0.18;
  }
  // The thread the ribbon turns round, hottest in the middle.
  float axis = exp(-abs(p.y) / (0.004 + 0.011 * uLine.x)) * pow(ends, 2.0 + 2.0 * uLine.z);
  sum.a += axis * (0.55 + 0.35 * life);
  sum.rgb += mix(uColors[0], uColors[1], 0.5 + 0.5 * x) * exp(-abs(p.y) / 0.05) * env * 0.4;
  return sum * (1.4 / (1.0 + 0.25 * uBand.x));
}
void main() {
  vec2 q = ball(at());
  vec2 h = hand();
  float near = min(uPointer.z, 2.0);
  float big = 0.94 * uGlass.x;
  float loud = (uMood.y + uMood.w) * uLevel;
  float hit = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    float d = abs(q.x - ball(uWaves[i].xy).x) - age * 1.3;
    hit += exp(-age * 1.5) * smoothstep(0.0, 0.12, age) * (0.5 + 0.9 * exp(-d * d * 14.0));
  }
  life = (0.38 * uMood.x + (0.35 + 0.9 * uLevel) * (uMood.y + uMood.w) + 0.78 * uMood.z + 0.6 * hit) * mix(0.05, 1.0, uOpen);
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
    float bent = smoothstep(0.84, 1.0, r) * uGlass.y;
    vec2 way = lean / max(length(lean), 1e-4);
    c = vec4(0);
    for (int i = 0; i < 3; i++) {
      float part = bent * (1.0 + 0.5 * uGlass.w * (float(i) - 1.0));
      vec2 p = lean * (1.0 - 1.35 * part * part);
      p.y *= mix(1.0, 0.3, clamp(part * 1.5, 0.0, 1.0));
      vec4 one = ribbon(p);
      // Each colour is bent a little more than the last, which parts them.
      c.rgb += one.rgb / 3.0 + 0.6 * uGlass.w * (vec3(i == 0, i == 1, i == 2) * one[i] - one.rgb / 3.0);
      c.a += one.a / 3.0;
    }
    // What comes round the rim has lost most of its light.
    c *= in1 * (1.0 - 0.55 * smoothstep(0.1, 0.5, bent));
    float side = pow(abs(q.x) / max(length(q), 1e-4), 3.0);
    shell = uGlass.z * in1 * (exp((r - 1.0) / 0.012) * (0.16 + 0.75 * side) + exp((r - 1.0) / 0.07) * (0.05 + 0.22 * side));
    vec3 tint = mix(uColors[1], uColors[0], smoothstep(-0.5, 0.5, q.x));
    // The rim parts the light into colours of its own.
    tint += uGlass.w * 0.5 * cos(TAU * (vec3(0.0, 0.33, 0.67) + 9.0 * (1.0 - r)));
    c.rgb += max(tint, 0.0) * shell;
    c.a += 0.12 * shell * side;
  } else c = ribbon(lean);
  lit(c.rgb * (1.0 + 0.4 * loud + 0.4 * hit), min(c.a, 1.5) * (1.0 + 0.3 * hit));
  o *= smoothstep(0.0, 0.35, uOpen);
}`;

/** Draws the filaments style, or nothing without WebGL2. */
export const createFilaments = orbPainter(filaments, (look) => ({
  uBand: [Math.min(5, look.count), look.height, look.waviness, look.energy],
  uLine: [look.thickness, look.spread, look.taper, look.scale],
  uGlass: [look.glass ? look.glassSize : 0, look.refraction, look.rim, look.fringe],
}));
