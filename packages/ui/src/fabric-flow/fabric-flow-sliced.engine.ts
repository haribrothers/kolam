// A row of upright bars that turns away in depth. Waves of colour run along the row: each lights a
// stretch of every bar, and where the stretches overlap the light adds up to white.
import { clothPainter, radians } from "./fabric-flow.engine";

// uRow: spacing in box heights, bar width, recede, curve. uWave: thickness, spread, height, count.
// uFrom: position, angle, blur, cuts. uRun: layers, and the way the waves run.
const sliced = `
uniform vec4 uRow, uWave, uFrom;
uniform vec2 uRun;
float row(float x) { return x / (1.0 - uRow.z * 0.62 * x); }
void main() {
  vec2 foot = vec2(0.5 * wide(), uFrom.x);
  vec2 p = spin(uFrom.y) * (at() - foot);
  vec2 hand = spin(uFrom.y) * (uPointer.xy - foot);
  float near = min(uPointer.z, 1.0);
  float t = uTime * 0.5 * uRun.y + uSeed;
  float m = max(1.0 - uRow.z * 0.62 * p.x, 0.02);
  float s = p.x / m;
  float pitch = uRow.x;
  // Each bar stands on the curve the row makes, smaller the farther it is.
  float focus = mix(row(-0.3), row(hand.x), near);
  vec3 sum = vec3(0);
  vec3 ink = vec3(0);
  float most = 0.0;
  for (float k = -1.0; k < 2.0; k++) {
    float i = floor(s / pitch) + k;
    float mid = (i + 0.5) * pitch;
    float off = abs(mid - focus) / (0.5 + 0.35 * uReach);
    float soft1 = uFrom.z * smoothstep(0.35, 2.2, off);
    float edge = 0.6 / uResolution.y / m / m + soft1 * pitch * 0.42;
    float half1 = 0.5 * pitch * uRow.y;
    float bar = smoothstep(half1 + edge, half1 - edge, abs(s - mid));
    if (bar <= 0.0) continue;
    float bump = 0.0;
    for (int w = 0; w < 3; w++) if (uWaves[w].z > 0.0) {
      float from = row((spin(uFrom.y) * (uWaves[w].xy - foot)).x);
      float d = abs(mid - from) - uWaves[w].z * 0.75;
      bump += exp(-d * d * 40.0 - uWaves[w].z * 0.7) * smoothstep(0.0, 0.25, uWaves[w].z);
    }
    float lift = exp(-pow((mid - hand.x / max(1.0 - uRow.z * 0.62 * hand.x, 0.05)) / (uReach * 1.1), 2.0)) * uPointer.z;
    float y = (p.y + uRow.w * 0.22 * p.x * p.x) / mix(1.0, m, 0.85);
    vec3 here = vec3(0);
    float over = 0.0;
    for (float l = 0.0; l < uRun.x; l++) {
      float a = mid * uWave.w * (2.6 + 0.9 * l) + t * (0.55 + 0.17 * l) + l * 2.1;
      float c = (l - 0.5 * (uRun.x - 1.0)) * 0.11 * uWave.y + uWave.z * (0.085 * sin(a) + 0.035 * sin(a * 2.3 + l)) - bump * 0.14 - lift * 0.03;
      float h = uWave.x * (0.062 + 0.036 * sin(a * 0.7 + l * 4.0)) + bump * 0.03;
      float b = 0.8 / uResolution.y + soft1 * 0.045;
      float up = smoothstep(h + b, h - b, abs(y - c)) * smoothstep(0.0, 1.0, uOpen * 2.2 - 0.6 - 0.35 * s);
      // Brightest at its top, like a tube lit from above.
      up *= 0.42 + 0.58 * smoothstep(h, -h, y - c);
      here += share(l, uRun.x) * up;
      over += up;
    }
    if (uFrom.w > 0.0) {
      float cut = abs(fract(y * uFrom.w * 2.2) - 0.5);
      cut = smoothstep(0.0, 0.03, cut - 0.07);
      here *= cut;
      over *= cut;
    }
    float tube = 1.0 - 0.45 * pow(abs(s - mid) / half1, 2.0) * (1.0 - soft1);
    float power = bar * tube * (1.0 + 0.9 * lift) * mix(1.0, 0.55, soft1);
    sum += (here + vec3(1) * pow(max(over - 0.85, 0.0), 1.3) * 0.75) * power;
    ink += here * power;
    most += over * power;
  }
  if (uDark > 0.5) o = vec4(sum, 1);
  else {
    float a = 1.0 - exp(-2.2 * most);
    vec3 c = ink / max(most, 1e-3);
    o = vec4(c * mix(1.0, 0.4, smoothstep(0.8, 1.9, most)) * a, a);
  }
}`;

/** Draws the sliced style, or nothing without WebGL2. */
export const createSliced = clothPainter(
  sliced,
  (look, high) => ({
    uRow: [(look.spacing * look.scale) / high, look.barWidth, look.recede, look.curve],
    uWave: [look.ribbonHeight, look.spread, look.waveHeight, look.waveCount],
    uFrom: [look.position, radians(look.angle), look.blur, look.cuts],
    uRun: [look.waveLayers, look.reverse ? -1 : 1],
  }),
  { count: 5 },
);
