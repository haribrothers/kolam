// A few glowing threads that swing wide on both sides and cross at one white-hot point.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

// uForm: crossings, wave count, pinch, spread. uMore: where they cross, depth, mirror, sway.
// uHalo: how far a halo reaches, the taper, lights that run by themselves, and nothing.
const place = `
uniform vec4 uForm, uMore, uHalo;
uniform float uThreads;
float L, gap, mid;
// How far a place is from the nearest crossing, and which one that is.
vec2 offOf(float x) {
  float n = uForm.x - 1.0;
  float k = clamp(floor((x - mid) / gap + 0.5 * n + 0.5), 0.0, n);
  return vec2(x - mid - gap * (k - 0.5 * n), k);
}
float thread(float x, float i) {
  float t = uTime * 0.35;
  float v = uThreads > 1.0 ? i / (uThreads - 1.0) * 2.0 - 1.0 : 0.6;
  vec2 at = offOf(x);
  float off = at.x;
  // Mirrored, the far side bends back the way it came; otherwise a thread runs straight through.
  float go = uMore.z > 0.5 ? sqrt(off * off + 0.0004) : x - mid;
  float open = min(abs(off) / (uForm.x > 1.5 ? 0.5 * gap : L * 0.9), 1.0);
  open = pow(sin(1.5708 * open), 0.7 + 1.2 * uForm.z);
  float lean = uMore.z > 0.5 ? 1.0 : sign(off) * (1.0 - 2.0 * mod(at.y, 2.0));
  float own = rnd(ivec3(int(i), 3, int(uSeed)));
  float wave = 0.34 * sin(uForm.y * 2.6 * go + own * 5.0 + t * (0.6 + 0.5 * own)) + 0.12 * uMore.w * sin(t * 1.4 + i * 1.7 + go * 2.0);
  return 0.52 * uForm.w * open * (lean * v * (0.85 + 0.15 * sin(t * 0.7 + i)) + wave * (0.4 + 0.6 * abs(v)));
}
void main() {
  float i = float(gl_InstanceID);
  L = halfway() + 0.06;
  gap = 2.0 * L / uForm.x;
  mid = (uMore.x - 0.5) * 2.0 * L;
  float s = along();
  if (i >= uThreads) {
    // The light of each crossing, a round glow on a square of its own.
    float n = i - uThreads;
    vec2 at = vec2(mid + gap * (n - 0.5 * (uForm.x - 1.0)), 0);
    vec2 q = vec2(s * 2.0 - 1.0, side());
    vInk = vec4(uColors[int(uCount)], smoothstep(0.3, 0.9, uDraw));
    vLine = vec4(q, -1.0, 1);
    put(at + q * vec2(0.34, 0.2));
    return;
  }
  // Steps lie closer together round the middle, where the threads turn most.
  float x = (s * 2.0 - 1.0) * L;
  float y = thread(x, i);
  float next = thread(x + 0.004, i);
  vec2 hand = toFlow(uPointer.xy);
  // The thread nearest the pointer, found where the pointer is.
  float best = 9.0;
  float who = 0.0;
  for (float j = 0.0; j < uThreads; j++) {
    float d = abs(thread(hand.x, j) - hand.y);
    if (d < best) { best = d; who = j; }
  }
  float here = uPointer.z * smoothstep(uReach * 1.6, uReach * 0.3, best);
  float mine = who == i ? here * (0.35 + 0.65 * bell((x - hand.x) / 0.7)) : 0.0;
  float off = offOf(x).x;
  float hot = bell(off / (0.03 + 0.03 * uForm.z)) + 0.4 * bell(off / 0.16);
  float run = 0.0;
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    vec2 from = toFlow(uWaves[k].xy);
    float way = from.x > mid ? -1.0 : 1.0;
    float head = (x - from.x) * way - uWaves[k].z * 1.3;
    run += bell(head / (head < 0.0 ? 0.22 : 0.05)) * smoothstep(3.0, 2.0, uWaves[k].z);
  }
  for (float k = 0.0; k < uHalo.z; k++) {
    float head = x - (fract(uTime * 0.11 + (k + rnd(ivec3(int(i), int(k), 9))) / uHalo.z) * 2.6 - 1.3) * L;
    run += 0.9 * bell(head / (head < 0.0 ? 0.16 : 0.025));
  }
  float close = 1.0 + 0.5 * uMore.y * sin(i * 2.4 + x * 1.3 + uTime * 0.2);
  float a = smoothstep(0.0, 0.1, uDraw * 1.15 * L - abs(off) + 0.02) * mix(1.0, 0.45 + 0.55 * close, min(uMore.y, 1.0));
  a *= mix(1.0, smoothstep(L, L * 0.45, abs(x)), uHalo.y) * (1.0 - 0.6 * here * (who == i ? 0.0 : 1.0));
  vInk = vec4(ramp(uThreads > 1.0 ? i / (uThreads - 1.0) : 0.0), a * (1.0 + 1.2 * mine + 1.5 * run));
  float wide = max(0.5 * uWide * uPx * mix(1.0, close, min(uMore.y, 1.0)) * (1.0 + 2.2 * mine + 1.2 * run), 0.5);
  vInk.a *= thin();
  float halo = uHalo.x * 46.0 * uPx * uResolution.y / (675.0 * uPx) * (1.0 + 0.5 * mine);
  vLine = vec4(side() * (wide + halo + 1.0), wide, halo, min(hot + 0.55 * mine + 0.7 * run, 1.0));
  lay(vec2(x, y), vec2(x + 0.004, next), (wide + halo + 1.0) / uResolution.y);
}`;

const paint = `
uniform vec3 uColors[6];
uniform float uCount;
void main() {
  if (vLine.z < 0.0) {
    vec2 q = vLine.xy;
    float r = length(q);
    float a = exp(-r * r * 220.0) * 1.2 + 0.45 * exp(-r * 8.0) * smoothstep(1.0, 0.5, r) + 0.5 * exp(-abs(q.y) * 90.0 - abs(q.x) * 5.0) * smoothstep(1.0, 0.6, abs(q.x));
    o = uDark > 0.5 ? vec4(mix(mix(uColors[0], uColors[int(uCount) - 1], q.x * 0.5 + 0.5), vInk.rgb, exp(-r * r * 22.0)) * a * vInk.a, 0)
      : vec4(vInk.rgb, 1) * min(a * 0.9, 1.0) * vInk.a;
    return;
  }
  float d = abs(vLine.x);
  float line = clamp(vLine.y + 0.5 - d, 0.0, 1.0);
  float far = d / max(vLine.z, 1.0);
  float halo = (0.16 * exp(-far * 9.0) * (1.0 - 0.75 * vLine.w) + 0.09 * (1.0 - 0.6 * vLine.w) * exp(-far * 3.5)) * smoothstep(1.0, 0.6, far);
  vec3 core = uColors[int(uCount)];
  if (uDark > 0.5) o = vec4((mix(vInk.rgb, core, 0.22 + 0.78 * vLine.w) * line + vInk.rgb * halo) * vInk.a, 0);
  else {
    float a = min((line + halo * 1.4) * vInk.a, 1.0);
    o = vec4(mix(vInk.rgb, core, 0.9 * vLine.w * line), 1) * a;
  }
}`;

const pinched: FlowStyle = {
  place,
  paint,
  strips: ({ scene: { settings } }) => [Math.min(settings.count, 24) + settings.crossings, 180],
  uniforms: ({ scene: { settings: look } }) => ({
    uThreads: Math.min(look.count, 24),
    uForm: [look.crossings, look.waveCount, look.pinch, look.spread],
    uMore: [look.position, look.depth, look.mirror ? 1 : 0, look.sway],
    uHalo: [look.glowReach, look.taper, look.pulses, 0],
  }),
};

/** Draws the pinched style, or nothing without WebGL2. */
export const createPinched = (canvas: HTMLCanvasElement) => flowPainter(canvas, 5, pinched);
