// One gradient over the whole box, from almost black to pale, folded like silk. The pointer drags it
// like wet paint: each stretch of its way pulls the colours along for a while.
import { scatter } from "../../lib/background/background";
import { type WashMoment, washPainter } from "./colour-wash.engine";

const most = 10;

// uFold: angle, fold, scale, softness. uForm: bands, radial, satin, reach of the hand.
const flow = `
uniform vec4 uFold, uForm, uDrags[${most}];
uniform vec2 uStart;
// The first colour in shadow.
vec3 deep() { return uColors[0] * vec3(0.5, 0.22, 0.3); }
vec3 stop(float i) {
  vec3 last = uColors[int(uCount) - 1];
  if (uDark > 0.5) return i < 0.5 ? uColors[0] * 0.045 : i < 1.5 ? deep() : i > uCount + 1.5 ? mix(last, vec3(1.0, 0.985, 0.95), 0.72) : i > uCount + 0.5 && uCount > 1.5 ? mix(last, vec3(1.0, 0.84, 0.7), 0.55) : uColors[int(i) - 2];
  // On a light page it is the other way round: pale, the last colour, the first, and its shadow.
  vec3 pale = mix(uColors[0], last, 0.35);
  return i < 0.5 ? mix(pale, vec3(1), 0.88) : i < 1.5 ? mix(pale, vec3(1), 0.5) : i > uCount + 1.5 ? mix(uColors[0], deep(), 0.8) : uColors[int(uCount + 1.0 - i)];
}
vec3 tone(float t) {
  // The ground is a third of it, then the colours one after another, deeper into the last.
  float many = uCount + 2.0;
  float at1 = clamp((t - 0.2) / 0.8, 0.0, 1.0) * many;
  float i = min(floor(at1), many - 1.0);
  float f = at1 - i;
  f = mix(smoothstep(0.5 - 0.5 * uFold.w - 0.01, 0.5 + 0.5 * uFold.w + 0.01, f), f, uFold.w);
  vec3 a = stop(i), b = stop(i + 1.0);
  return sqrt(mix(a * a, b * b, f));
}
void main() {
  vec2 p = at();
  vec2 c0 = vec2(0.5 * wide(), 0.5);
  float r = 0.26 * uForm.w;
  for (int i = 0; i < ${most}; i++) {
    // The newest come first, so the first that is gone is the last.
    if (uDrags[i].z == 0.0 && uDrags[i].w == 0.0) break;
    vec2 d = p - uDrags[i].xy;
    p -= uDrags[i].zw * exp(-pow(dot(d, d) / (r * r * 0.5), 2.0));
  }
  vec2 d = p - uPen.xy;
  p -= d * 0.3 * min(uPen.z, 1.6) * exp(-dot(d, d) / (r * r));
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    vec2 w = p - uWaves[i].xy;
    float turn = 5.2 * smoothstep(0.0, 0.7, age) * pow(max(1.0 - age / 3.4, 0.0), 2.0);
    p = uWaves[i].xy + spin(turn * exp(-dot(w, w) / 0.045)) * w;
  }
  float t = uTime * 0.34;
  vec2 along = vec2(cos(uFold.x), -sin(uFold.x));
  float span = abs(along.x) * wide() + abs(along.y);
  vec2 q = p - c0;
  float u = dot(q, along), v = dot(q, vec2(-along.y, along.x));
  vec2 z = vec2(u, v) / uFold.z + uStart;
  float a = z.y * 3.1 + t * 0.7 + 1.15 * sin(z.x * 1.5 - t * 0.5 + 0.8);
  float b = z.y * 4.1 - z.x * 1.6 - t * 0.6 + 1.4 * sin(z.x * 1.4 + a * 0.5);
  float fold = sin(a + 0.55 * sin(a)) * 0.7 + 0.34 * sin(b);
  float g = u / span + 0.5;
  if (uForm.y > 0.5) g = 1.06 - length(p - c0 - along * span * 0.42) / (span * 0.92);
  g += uFold.y * 0.36 * fold * mix(1.0, 0.45, smoothstep(0.2, 0.6, abs(g - 0.5)));
  float run = g * uForm.x;
  // Several bands run there and back, so none of them ends in an edge.
  if (uForm.x > 1.5) run = 1.0 - abs(mod(run + 0.0, 2.0) - 1.0);
  vec3 c = tone(clamp(run, 0.0, 1.0));
  vec2 slope = vec2(dFdx(g), -dFdy(g)) * uResolution.y;
  float face = dot(normalize(vec3(-slope * 0.6, 1.0)), normalize(vec3(-0.55, -0.6, 0.62)));
  float sheen = pow(max(face, 0.0), 7.0);
  // Pale cloth has faint shadows.
  float satin = uForm.z * (uDark > 0.5 ? 1.0 - 0.5 * smoothstep(0.6, 0.95, run) : 0.75 * smoothstep(0.35, 0.8, run));
  c *= 1.0 + satin * (2.8 * (face - 0.6));
  c += c * satin * 1.4 * sheen + vec3(0.5) * satin * sheen * sheen * dot(c, vec3(0.4));
  float open = smoothstep(0.0, 0.5, uOpen * (0.62 * length(vec2(wide(), 1.0)) + 0.5) - length(at() - c0));
  // On a light page it starts from the page's own ground.
  float page = uDark > 0.5 ? 1.0 : smoothstep(0.14, 0.42, run);
  show(c, uOpen >= 1.0 ? page : open * page);
}`;

/** How far a seed moves the cloth from where the default one has it. */
const from = (seed: number, salt: number) => (scatter(seed, salt) - scatter(108, salt)) * 3;

interface FlowMoment extends WashMoment {
  /** Stretches of the hand's way: where each was, how far it went, and how fresh it is. */
  drags: { x: number; y: number; dx: number; dy: number; heat: number }[];
  lastX: number;
  lastY: number;
}

/** Draws the flow style, or nothing without WebGL2. */
export const createFlow = washPainter<FlowMoment>(flow, {
  wave: 3.4,
  start: () => ({ x: 0.5, y: 0.5, near: 0, drags: [], lastX: 0.5, lastY: 0.5 }),
  step(moment, { settings: look }, seconds) {
    const cool = Math.exp(-seconds * 1.7);
    moment.drags = moment.drags
      .map((one) => ({ ...one, heat: one.heat * cool }))
      .filter(({ heat }) => heat > 0.01);
    if (moment.near < 0.15) [moment.lastX, moment.lastY] = [moment.x, moment.y];
    const [dx, dy] = [moment.x - moment.lastX, moment.y - moment.lastY];
    const newest = moment.drags.at(-1);
    const far = Math.hypot(dx, dy);
    if (far < 0.002) return;
    // A stretch grows until it is long enough, and then the next begins.
    if (newest && newest.heat > 0.4 && Math.hypot(newest.dx, newest.dy) < 0.07 * look.pointerSize) {
      newest.dx += dx;
      newest.dy += dy;
      newest.x = moment.x;
      newest.y = moment.y;
      newest.heat = 1;
    } else
      moment.drags = [...moment.drags, { x: moment.x, y: moment.y, dx, dy, heat: 1 }].slice(-most);
    [moment.lastX, moment.lastY] = [moment.x, moment.y];
  },
  uniforms: (look, { drags }) => ({
    uFold: [(look.angle * Math.PI) / 180, look.fold, look.scale, look.softness],
    // Each seed shows another part of the cloth.
    uStart: [2.606 + from(look.seed, 3), 2.198 + from(look.seed, 4)],
    uForm: [look.bands, look.type === "radial" ? 1 : 0, look.satin, look.pointerSize],
    // The newest first, as each pulled what the ones before it had left.
    uDrags: Array.from({ length: most }, (_, i) => {
      const one = drags[drags.length - 1 - i];
      const pull = 1.15 * look.pointerPull * (one?.heat ?? 0);
      return one ? [one.x, one.y, one.dx * pull, one.dy * pull] : [0, 0, 0, 0];
    }).flat(),
  }),
});
