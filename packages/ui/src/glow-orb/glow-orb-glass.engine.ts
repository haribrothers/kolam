// A dark, hollow ball: braided threads of white-hot light round its rim, and thousands of specks of
// dust pooled inside it.
import { orbPainter } from "./glow-orb.engine";

/** The rim, in radii: there is room round it for its flares. */
const rim = "const float RIM = 0.84;";

// uRim: threads, crackle, flares, haze. uDust: fill, depth, sway, twinkle. uFlow: motion, shape.
const glass = `${rim}
uniform vec4 uRim, uDust;
void main() {
  vec2 q = ball(at());
  float r = length(q);
  vec2 way = q / max(r, 1e-4);
  float a = atan(q.y, q.x);
  float t = uTime;
  vec2 h = hand();
  float near = min(uPointer.z, 2.0);
  float toward = near * exp(-dot(way - normalize(h + 1e-4), way - normalize(h + 1e-4)) * 2.2);
  float loud = (uMood.y + uMood.w) * uLevel;
  float hit = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) hit += exp(-uWaves[i].z * 2.2) * smoothstep(0.0, 0.12, uWaves[i].z);
  float px = dot1();
  float s = r - RIM * mix(0.7, 1.0, uOpen);
  float heat = 0.8 + 0.5 * toward + 0.55 * loud + 0.5 * hit;
  float rough = uRim.y * (1.0 + 0.8 * loud + 0.6 * toward + hit);
  float core = 0.0;
  // The threads are near the rim, and nowhere else is worth the work.
  for (float i = 0.0; i < 5.0; i++) {
    if (i >= uRim.x || abs(s) > 0.16 + 0.05 * rough) break;
    float turns = 3.0 + mod(i * 2.0, 5.0);
    float off = 0.019 * sin(turns * a + i * 2.4 + t * (0.5 + 0.17 * i) * (mod(i, 2.0) * 2.0 - 1.0));
    off += 0.05 * (soft(way * 2.1 + i * 7.3 + t * 0.25, 20 + int(i)) - 0.5);
    off += rough * 0.05 * (soft(way * (9.0 + 2.0 * i) + vec2(t * 0.9, i * 3.0), 30 + int(i)) - 0.5);
    off += rough * 0.04 * (soft(way * (26.0 + 5.0 * i) - vec2(t * 1.6, i), 40 + int(i)) - 0.5);
    float w = max(px * 0.55, 0.0018) * (0.5 + 1.2 * soft(way * 3.0 + i * 5.0 - t * 0.4, 50 + int(i)));
    core += 1.0 / (1.0 + pow(abs(s - off) / w, 1.8)) * (i < 3.0 ? 1.0 : 0.6);
  }
  float lick = soft(way * 2.3 + vec2(t * 0.22, -t * 0.3), 60);
  lick = lick * lick * (0.6 + 0.9 * soft(way * 5.5 + vec2(r * 3.0 - t * 0.7), 61));
  float reach = 0.022 + (0.05 + 0.22 * uRim.z * lick) * (1.0 + 0.9 * toward + 0.5 * loud + 0.7 * hit);
  float glow = s > 0.0 ? exp(-s / reach) : exp(s / 0.02);
  float bleed = 0.22 * exp(-abs(s) / 0.1);
  vec3 hue = mix(uColors[0], uColors[1], smoothstep(-0.8, 0.8, sin(a * 1.0 + t * 0.15 + 1.2 * lick)));
  vec3 c = hue * (glow * 0.62 + bleed * 0.6 + core * 0.5) * heat;
  // A mist in the pool, and a faint sheen up the sides, so the ball reads as hollow.
  float in1 = smoothstep(0.0, -0.05, s);
  float pool = smoothstep(-0.25 + 0.9 * uDust.x, -1.0, q.y + 0.2 * (soft(q * 2.0 + t * 0.1, 70) - 0.5) - 0.28 * q.x * q.x);
  c += mix(mix(uColors[0], uColors[1], smoothstep(0.6, -0.6, q.x)), uColors[2], 0.5 * soft(q * 1.7 - t * 0.08, 71)) * in1 * uRim.w * (0.75 * pool + 0.1 * pow(r / RIM, 6.0));
  lit(c * uOpen, min(core * 0.85 * heat, 1.6) * uOpen);
}`;

const place = `${rim}
uniform vec4 uRim, uDust, uFlow;
uniform float uSparks;
out vec4 vHue;
void main() {
  int id = gl_VertexID;
  vec4 u = vec4(rnd(ivec3(id, 1, 0)), rnd(ivec3(id, 2, 0)), rnd(ivec3(id, 3, 0)), rnd(ivec3(id, 4, 0)));
  float t = uTime * uFlow.z;
  vec2 q;
  float bright, size = 1.0, white = 0.0, side = 0.0;
  if (float(id) < uSparks) {
    // A spark leaves the rim, slows down and goes out.
    float life = fract(u.x + uTime * (0.14 + 0.2 * u.y));
    float a = TAU * (u.z + 0.618 * floor(u.x + uTime * (0.14 + 0.2 * u.y)));
    float far = (1.0 - (1.0 - life) * (1.0 - life)) * (0.05 + 0.2 * u.w);
    q = vec2(cos(a + far), sin(a + far)) * (RIM + far);
    bright = smoothstep(0.0, 0.1, life) * (1.0 - life) * 1.4;
    size = 1.6;
    white = 0.6;
  } else {
    float run = uFlow.x < 0.5 ? t * 0.03 : uFlow.x < 1.5 ? -t * 0.03 : 0.0;
    float v = fract(u.x + run * (0.5 + u.w));
    // Most of it lies in the pool, some clings to the sides, and a little floats above.
    float kind = rnd(ivec3(id, 5, 0));
    float up = 0.4 + uDust.x * uDust.x;
    float y = kind < 0.74 ? -0.97 - 0.42 * up * log(1.0 - 0.96 * v) : kind < 0.965 ? -0.95 + (0.75 + 1.2 * uDust.x) * pow(v, 1.5) : -0.6 + 1.5 * v;
    float seen = smoothstep(0.0, 0.04, v) * smoothstep(1.0, 0.9, v);
    if (uFlow.x > 1.5) seen = 1.0;
    float turn = TAU * u.y + uMood.z * uTurn * (0.5 + 0.5 * u.w) + (uFlow.x > 2.5 ? t * (0.25 + 0.3 * u.w) : 0.0);
    float out1 = kind < 0.74 ? pow(u.z, 0.36) : kind < 0.965 ? 0.97 + 0.03 * u.z : sqrt(u.z) * 0.9;
    if (uFlow.x > 1.5 && uFlow.x < 2.5) {
      y += 0.09 * sin(t * (0.3 + 0.4 * u.w) + u.y * 40.0);
      turn += 0.25 * sin(t * 0.2 + u.x * 30.0);
    }
    float leap = 0.0;
    for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
      float k = uWaves[i].z / (0.7 + 0.9 * u.w);
      if (k < 1.0) leap += 4.0 * k * (1.0 - k) * (0.15 + 0.75 * u.z * u.y);
    }
    leap += 0.16 * uMood.w * uLevel * u.w * (0.5 + 0.5 * sin(uTime * 6.0 + u.y * TAU));
    y = min(y + leap, 0.97);
    vec3 p = vec3(cos(turn) * out1, y, sin(turn) * out1);
    p.xz *= sqrt(max(1.0 - y * y, 0.0));
    p.x += 0.12 * uDust.z * sin(uTime * 0.7 + y * 4.0 + p.z * 2.0);
    q = p.xy * (1.0 + 0.12 * uDust.y * p.z);
    // It gathers from the rim as it comes in.
    q *= mix(1.6 - 0.6 * u.w, 1.0, uOpen);
    // The pointer makes a hollow, and what was in it is packed round its edge.
    vec2 d = q - hand() / RIM;
    float hole = 0.36 * min(uPointer.z, 1.6) + 1e-3;
    float x = length(d) / hole;
    float pushed = 0.0;
    if (x < 1.22) {
      q += normalize(d + 1e-5) * hole * (1.0 + 0.15 * x * x - x);
      pushed = min(uPointer.z, 1.0);
    }
    q *= min(1.0, 0.985 / max(length(q), 1e-4)) * RIM * 0.95;
    float white0 = kind > 0.965 ? 0.9 : 0.75 * smoothstep(-0.2, 0.5, y);
    float front = 0.5 + 0.5 * p.z;
    // The colour of the rim beside it.
    side = -p.x + 0.5 * (u.y - 0.5);
    size = mix(1.0, 0.55 + 1.0 * front, uDust.y);
    bright = mix(0.75, 0.25 + 0.75 * front, uDust.y) * (0.5 + 0.8 * u.w);
    bright *= 1.0 - uDust.w * (0.5 + 0.5 * sin(uTime * (1.0 + 2.0 * u.x) + u.z * 60.0));
    bright = bright * seen * mix(1.9 - 0.9 * smoothstep(-0.7, -0.95, y), 1.0, white0) * smoothstep(0.0, 0.5, uOpen) + 0.35 * pushed;
    white = clamp(white0 + 0.5 * pushed + (u.w > 0.96 ? 0.6 : 0.0), 0.0, 1.0);
  }
  // Finer in a small orb, where they would be blocks.
  float half1 = max(1.25 * size * uPx * min(1.0, uOrb * uResolution.y / uPx / 110.0), 0.5);
  vec2 at = vec2(0.5 * wide() + q.x * uOrb, 0.5 + q.y * uOrb) * uResolution.y;
  gl_PointSize = 2.0 * half1;
  gl_Position = vec4(at / uResolution * 2.0 - 1.0, 0, 1);
  vec3 hue = mix(mix(mix(uColors[0], uColors[1], smoothstep(-0.7, 0.7, side)), uColors[2], 0.3 * step(0.55, u.y)), uDark > 0.5 ? vec3(1) : uColors[0] * 0.5, 0.85 * white);
  vHue = vec4(hue, clamp(bright, 0.0, 1.0) * min(1.0, 1.3 * half1));
}`;

const speck = `
uniform vec4 uFlow;
in vec4 vHue;
void main() {
  float a = vHue.a * (uFlow.y > 0.5 ? smoothstep(1.05, 0.6, length(gl_PointCoord * 2.0 - 1.0)) : 1.0);
  o = vec4(vHue.rgb * a, a);
}`;

const motions = ["rise", "fall", "drift", "orbit"];

/** Draws the glass style, or nothing without WebGL2. */
export const createGlass = orbPainter(
  glass,
  (look) => ({
    uRim: [look.rimThreads, look.crackle, look.flares, look.haze],
    uDust: [look.fill, look.depth, look.sway, look.twinkle],
    uFlow: [
      motions.indexOf(look.dustMotion),
      look.dustShape === "round" ? 1 : 0,
      look.dustSpeed,
      0,
    ],
    uSparks: Math.round(look.sparks * 160),
  }),
  {
    vertex: place,
    speck,
    // A small orb has fewer, or they would fill it.
    specks: (look, radius) =>
      look.dustCount * Math.min(1, (radius / 160) ** 1.3) + Math.round(look.sparks * 160),
    floor: 0.6,
  },
);
