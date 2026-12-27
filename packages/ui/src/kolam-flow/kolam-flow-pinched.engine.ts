// A few glowing threads that swing high and low on both sides, and run together in the middle into
// one long white flare.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

// uForm: crossings, wave count, pinch, spread. uMore: where they cross, depth, mirror, sway.
// uHalo: how far a halo reaches, the taper, lights that run by themselves, and nothing.
const place = `
uniform vec4 uForm, uMore, uHalo;
uniform float uThreads;
out float vSteep, vShare;
float L, gap, mid, room;
// How far a place is from the nearest crossing, and which one that is.
vec2 offOf(float x) {
  float n = uForm.x - 1.0;
  float k = clamp(floor((x - mid) / gap + 0.5 * n + 0.5), 0.0, n);
  return vec2(x - mid - gap * (k - 0.5 * n), k);
}
float thread(float x, float i) {
  float t = uTime * 0.35;
  vec2 at = offOf(x);
  float off = at.x;
  // Mirrored, the far side bends back the way it came; otherwise a thread runs straight through.
  // Between two crossings it slows to a stop before it turns back, so it has no corner there.
  float go = uMore.z < 0.5 ? x - mid : uForm.x > 1.5 ? room * sin(1.5708 * min(abs(off) / room, 1.0)) : abs(off);
  float lean = uMore.z > 0.5 ? 1.0 : sign(off) * (1.0 - 2.0 * mod(at.y, 2.0));
  // The threads leave the crossing side by side, so they run together for a while before they part.
  float open = 1.0 - exp(-pow(off / (min(room, 0.9) * (0.11 + 0.22 * uForm.z)), 2.0));
  // Each has a height and a phase of its own, far from its neighbours', and swings up and down at
  // least once between the crossing and the end of its side.
  float own = fract(i * 0.618 + rnd(ivec3(3, 5, int(uSeed))));
  float k = uForm.y * TAU * (1.05 + 0.3 * fract(i * 0.382 + 0.2)) / max(room, 0.3);
  float wave = sin(k * go + TAU * i * 0.382 - t * 0.6 + 0.5 * sin(t * 0.7 + i * 2.4)) + 0.22 * uMore.w * sin(t * 1.4 + i * 1.7 + go * 3.0);
  return 0.36 * uForm.w * open * lean * (0.45 + 0.55 * own) * wave;
}
void main() {
  float i = float(gl_InstanceID);
  L = halfway() + 0.06;
  gap = 2.0 * L / uForm.x;
  mid = (uMore.x - 0.5) * 2.0 * L;
  // How far a thread has on each side of a crossing.
  room = uForm.x > 1.5 ? 0.5 * gap : L;
  float s = along();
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
  // Where the threads run together they burn white: a long flare, drawn out along them.
  float flare = min(room, 0.9) * (0.11 + 0.2 * uForm.z);
  float hot = bell(off / flare) + 0.35 * bell(off / (flare * 2.2));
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
  float wide = max(0.5 * uWide * uPx * mix(1.0, close, min(uMore.y, 1.0)) * (1.0 + 2.2 * mine + 1.2 * run + 0.9 * hot), 0.5);
  vInk.a *= thin();
  float halo = uHalo.x * 0.1 * uResolution.y * (1.0 + 0.5 * mine);
  // Many threads share the light that a few would have.
  vShare = min(1.0, pow(6.0 / uThreads, 1.3));
  halo *= sqrt(vShare);
  float all = wide + halo + 1.0;
  // The strip is as tall as its halo is wide and only ever moves up and down, so it can't fold over
  // itself where the thread bends. How far it is from the thread is worked out for each pixel.
  vSteep = length(vec2(1.0, (next - y) / 0.004));
  vLine = vec4(side() * all * vSteep, wide, halo, min(hot + 0.55 * mine + 0.7 * run, 1.0));
  put(vec2(x, y + side() * all * vSteep / uResolution.y / uScale));
}`;

const paint = `
uniform vec3 uColors[6];
uniform float uCount;
in float vSteep, vShare;
void main() {
  float d = abs(vLine.x) / vSteep;
  float line = clamp(vLine.y + 0.5 - d, 0.0, 1.0);
  float far = d / max(vLine.z, 1.0);
  // Where all the halos lie on one another each gives less light.
  float halo = (0.2 * exp(-far * 12.0) + 0.1 * exp(-far * 3.5)) * (1.0 - 0.35 * vLine.w) * smoothstep(1.0, 0.5, far) * vShare;
  vec3 core = uColors[int(uCount)];
  if (uDark > 0.5) o = vec4((mix(vInk.rgb, core, 0.15 + 0.85 * vLine.w) * line * sqrt(vShare) + mix(vInk.rgb, core, 0.5 * vLine.w) * halo) * vInk.a, 0);
  else {
    float a = min((line + halo * 1.4) * vInk.a, 1.0);
    o = vec4(mix(vInk.rgb, core, 0.9 * vLine.w * line), 1) * a;
  }
}`;

const pinched: FlowStyle = {
  place,
  paint,
  strips: ({ scene: { settings } }) => [Math.min(settings.count, 24), 260],
  uniforms: ({ scene: { settings: look } }) => ({
    uThreads: Math.min(look.count, 24),
    uForm: [look.crossings, look.waveCount, look.pinch, look.spread],
    uMore: [look.position, look.depth, look.mirror ? 1 : 0, look.sway],
    uHalo: [look.glowReach, look.taper, look.pulses, 0],
  }),
};

/** Draws the pinched style, or nothing without WebGL2. */
export const createPinched = (canvas: HTMLCanvasElement) => flowPainter(canvas, 5, pinched);
