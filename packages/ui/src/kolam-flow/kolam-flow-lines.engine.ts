// One sheet of hairlines in the air. A thread keeps its place across the sheet, and the sheet rolls
// over as it runs: where it turns edge-on its threads crowd together into a bright crease.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

// uForm: height, gap, folds, split. uMore: fray, taper, softness, pointer effect.
// `sheet(s, v)` is where the thread `v` (-1 to 1 across the sheet) is at `s` (0 to 1 along it), and
// how near it is.
const place = `
uniform vec4 uForm, uMore;
uniform float uThreads;
float lit;
vec2 hand;
vec3 sheet(float s, float v) {
  float L = halfway() + 0.12;
  float x = (s * 2.0 - 1.0) * L;
  float t = uTime * 0.2 + uSeed * 1.7;
  float far = smoothstep(0.2, 0.85, s);
  float steer = uMore.w == 0.0 ? uPointer.z : 0.0;
  float tall = uForm.x * (1.0 - 1.1 * steer * hand.y);
  float w = v * uForm.y;
  // Each thread is a little further round the roll than the one before, and more so as it runs.
  float turned = 1.5 * steer * hand.x + 1.3 * sin(t * 0.7) + 0.5;
  float ph = w * (0.5 + 1.8 * uForm.z * far) + (3.0 * x + turned) * far;
  float open = 0.05 + 0.24 * smoothstep(0.0, 0.6, s);
  float y = 0.4 - 0.62 * smoothstep(0.0, 1.1, s) + 0.1 * tall * sin(x * 2.4 - t * 1.4 + 1.5 * steer * hand.x) * (0.3 + far);
  y += open * tall * (mix(w * 1.1, sin(ph), far) + far * (0.45 * w + 0.4 * sin(ph * 0.37 + 2.0 - t * 0.5)));
  y += uForm.w * 0.2 * floor(v * 1.4999 + 0.5) * smoothstep(0.1, 0.7, s);
  y += uMore.x * 0.09 * far * (own(1) - 0.5 + 0.6 * sin(x * (3.0 + 5.0 * own(2)) + own(3) * 40.0 + t * 3.0));
  float z = cos(ph) * far;
  x += 0.1 * z * tall;
  return vec3(x, y, z);
}
vec3 moved(float s, float v) {
  vec3 p = sheet(s, v);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    vec2 from = toFlow(uWaves[i].xy);
    float off = abs(p.x - from.x) - 1.2 * ran(age) + 0.05;
    float swell = bell(off / 0.16) * exp(-age * 0.7) * smoothstep(0.0, 0.12, age);
    p.y -= swell * 0.1 * sin(off * 14.0 + 1.0) * (1.0 + 0.5 * v);
    lit += swell;
  }
  vec2 d = p.xy - hand;
  float near = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  if (uMore.w == 1.0) p.y += sign(d.y) * near * 0.7 * (uReach - min(abs(d.y), uReach));
  lit += near * (uMore.w == 2.0 ? 1.6 : 0.6);
  return p;
}
void main() {
  hand = toFlow(uPointer.xy);
  float v = (float(gl_InstanceID) + 0.5) / uThreads * 2.0 - 1.0;
  float s = along();
  vec3 q = moved(s + 0.004, v);
  vec3 w = moved(s, v + 0.02);
  lit = 0.0;
  vec3 p = moved(s, v);
  // How close its neighbours lie here: 1 where the sheet is edge-on.
  float crowd = 1.0 / (1.0 + pow(abs(w.y - p.y) / 0.02 * 5.5, 2.0));
  float tip = s - (uDraw * 1.35 - 0.2 - 0.15 * own(5));
  float a = smoothstep(0.0, -0.12, tip) * mix(0.3, 0.62, smoothstep(0.1, 0.6, s)) * (1.0 + 0.5 * p.z) * (1.0 - 0.85 * smoothstep(0.6, 1.0, s));
  a *= mix(1.0, smoothstep(0.0, 0.35, s) * smoothstep(1.0, 0.6, s), uMore.y);
  a *= 1.0 + 0.8 * crowd + 1.4 * lit;
  if (uMore.w == 2.0) a *= mix(1.0, 0.45 + 0.55 * min(lit, 1.0), uPointer.z);
  vInk = vec4(mix(ramp(s * 0.75 + 0.2 * v + 0.12), vec3(1), uDark * min(crowd * 0.75 + 0.3 * lit, 1.0)), a);
  // The line's half width and the strip's, in pixels of the sheet.
  float wide = max(0.5 * uWide * uPx * (0.85 + 0.35 * p.z + 0.4 * crowd), 0.5);
  vInk.a *= thin();
  float blur = uMore.z * 6.0 * uPx;
  vLine = vec4(side() * (wide + blur + 1.0), wide, blur, crowd);
  lay(p.xy, q.xy, (wide + blur + 1.0) / uResolution.y);
}`;

const paint = `
void main() {
  float a = clamp(vLine.y + 0.5 - abs(vLine.x), 0.0, 1.0);
  if (vLine.z > 0.0) a = min(1.0, 2.0 * vLine.y / (vLine.y + vLine.z)) * exp(-pow(vLine.x / (vLine.y + 0.5 * vLine.z), 2.0));
  light(vInk.rgb, uDark > 0.5 ? 0.0 : vLine.w, a * vInk.a);
}`;

const lines: FlowStyle = {
  place,
  paint,
  strips: ({ scene: { settings }, eased }) => [
    settings.count,
    [190, 150, 120, 100, 84][eased] ?? 84,
  ],
  uniforms: ({ scene: { settings: look } }) => ({
    uThreads: look.count,
    uForm: [look.height, look.gap, look.folds, look.split],
    uMore: [
      look.fray,
      look.taper,
      look.softness,
      ["steer", "part", "focus"].indexOf(look.pointerEffect),
    ],
  }),
};

/** Draws the lines style, or nothing without WebGL2. */
export const createLines = (canvas: HTMLCanvasElement) => flowPainter(canvas, 3, lines);
