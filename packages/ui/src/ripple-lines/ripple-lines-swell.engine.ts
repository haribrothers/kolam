// Lines side by side over the whole box that bend together, with a band of light running through
// them that thickens them and draws them close. With the light turned down they are the threads of a
// hanging curtain instead, which gather into folds and are dragged along by the pointer.
import { clamp } from "../../lib/background/background";
import { numberSheet, springClock, springNet, springOf } from "../../lib/spring-net/spring-net";
import { linePainter } from "./ripple-lines.engine";

/** Places of the net for one box height, and how many lie outside the box on each side. */
const fine = 16;
const rim = 3;

const swell = `
uniform sampler2D uNet;
uniform vec4 uNetSize;
uniform float uLine;
// How far the net has been dragged at a place, smooth between its places.
vec2 dragged(vec2 p) {
  vec2 g = (p + mid()) * uNetSize.z + uNetSize.w - 0.5;
  vec2 i = floor(g), f = g - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w3 = f * f * f / 6.0;
  vec2 w1 = 2.0 / 3.0 - f * f * (1.0 - 0.5 * f);
  vec2 a = w0 + w1, b = 1.0 - a;
  vec2 lo = (i - 0.5 + w1 / a) / uNetSize.xy, hi = (i + 1.5 + w3 / b) / uNetSize.xy;
  return (texture(uNet, lo).xy * a.x + texture(uNet, vec2(hi.x, lo.y)).xy * b.x) * a.y
    + (texture(uNet, vec2(lo.x, hi.y)).xy * a.x + texture(uNet, hi).xy * b.x) * b.y;
}
float broad;
// The two bands of light, uneven along the lines, and where the first one's middle is.
vec2 bands(float u, float v, out float middle) {
  float t = uTime * 0.16 + seed(1);
  middle = broad * (0.1 + 0.62 * sin(t * 0.7)) + 0.12 * sin(u * 1.2 - t * 1.3);
  float wide = broad * 0.27 * uShine.y * (1.0 + 0.35 * sin(u * 2.1 + t * 1.7));
  float one = (v - middle) / wide;
  float two = (v - middle + broad * (0.78 + 0.1 * sin(t)) - 0.07 * sin(u * 1.7 + t)) / (broad * 0.085 * uShine.y);
  return vec2(exp(-one * one), 0.75 * exp(-two * two)) * uShine.x;
}
// Where a point of a line lies, before it is turned and dragged: u along the line, v across.
vec2 lie(float u, float v) {
  float k = uWave.y, t = uTime * 0.3, own = v * uWave.z;
  float y = v + uWave.x * (0.085 * sin(u * 2.3 * k + own * 1.5 + t + seed(2)) + 0.032 * sin(u * 5.1 * k - own * 2.9 - t * 1.5 + seed(3)));
  float middle;
  vec2 l = bands(u, v, middle);
  y -= (v - middle) * 0.42 * l.x;
  // With no band of light the lines gather into two slow folds.
  for (float i = 0.0; i < 2.0; i++) {
    float at = broad * (0.55 * sin(t * 0.5 + seed(4) + i * 2.6) + (i - 0.5) * 0.7) + 0.13 * sin(u * 2.6 * k + t * 1.2 + i * 2.0);
    float d = (v - at) / (0.24 - 0.08 * i);
    y -= (v - at) * (0.84 - 0.12 * i) * min(uWave.x, 1.3) * (1.0 - uShine.x) * exp(-d * d);
  }
  return spin(uLay.x) * vec2(u, y);
}
// The pointer swells the lines apart, or draws a curtain's threads together, and a click's ring
// shakes them as it passes.
vec2 moved(vec2 p, out float lit) {
  vec2 d = p + mid() - uPointer.xy;
  float near = reach(d, uReach * 1.25);
  lit = near * max(uHold.x, 0.0);
  vec2 q = p + d * near * uHold.x * mix(-0.5, 1.25, uShine.x);
  vec2 across = spin(uLay.x) * vec2(0, 1);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    float far = length(p + mid() - uWaves[i].xy) - age * 0.62;
    float on = smoothstep(0.1, -0.06, far) * exp(min(far, 0.0) / (0.07 + 0.05 * uHold.y * (0.4 + uHold.z))) * exp(-age * 0.75) * smoothstep(0.0, 0.3, age);
    q += across * 0.022 * on * sin(far * 46.0);
    lit += on * 0.9;
  }
  return q;
}
void main() {
  broad = uLay.z;
  float u = (along() * 2.0 - 1.0) * (uLay.y + 0.22);
  float gap = 2.0 * broad * 1.16 / uLay.w;
  float v = (float(gl_InstanceID) + 0.5 - 0.5 * uLay.w) * gap;
  float lit, off;
  vec2 a = moved(lie(u, v), lit);
  vec2 b = moved(lie(u + 0.004, v), off);
  vec2 c = moved(lie(u, v + 0.004), off);
  vec2 drag = dragged(a), dragB = dragged(b), dragC = dragged(c);
  vec2 way = normalize(b + dragB - a - drag);
  // How far it is to the next line here, as a share of how far it is at rest.
  float room = max(abs(dot(c + dragC - a - drag, vec2(-way.y, way.x))) / 0.004, 0.02);
  vec2 l = bands(u, v, off);
  float light = max(max(l.x, l.y), lit * 0.8);
  float scan = (v / broad - uShine.z) / 0.09;
  light = max(light, exp(-scan * scan));
  float crowd = clamp(1.0 / room - 1.0, 0.0, 3.0);
  // They come in from one side, with light at their ends.
  float front = uShine.w * 1.5 - (u / uLay.y * 0.5 + 0.5) - 0.12 * rnd(ivec3(gl_InstanceID, 1, 1));
  float in_ = uShine.w < 1.0 ? smoothstep(0.0, 0.1, front) : 1.0;
  if (uShine.w < 1.0) light += exp(-front * front * 160.0);
  vec3 hue = mix(uColors[1], uColors[2], 0.5 + 0.5 * sin(u * 1.6 + v * 2.0 - uHold.w * 1.5));
  hue = mix(uColors[0], hue, min(max(light * 2.2, crowd * 0.5), 1.0));
  float thick = uLine * 0.5 + gap * uResolution.y * min(room, 1.15) * 0.27 * light * light * (0.75 + 0.25 * uLine / uPx);
  float pale = mix(0.6, 0.88, uShine.x);
  put(a + drag, way, u, thick, 0.5, hue, (pale + 1.35 * light + crowd * 0.75 * (1.0 - uShine.x)) * in_);
}`;

export const createSwell = linePainter(swell, (gl) => {
  const sheet = numberSheet(gl);
  const clock = springClock();
  let net = springNet(1, 1);
  let last = [0, 0];
  return {
    lay({ scene, now, seconds, fresh, eased }, { broad }) {
      const { settings: look, width, height } = scene;
      const columns = Math.ceil((width / height) * fine) + rim * 2;
      const rows = fine + rim * 2;
      if (fresh || net.columns !== columns) net = springNet(columns, rows);
      const here = [now.x, now.y];
      if (fresh || now.near < 0.05) last = here;
      const from = last;
      const spring = springOf(look.returnTime, look.bounce);
      // The pointer takes the threads it touches along, at its own speed.
      const run = here.map((to, i) =>
        clamp((to - (from[i] ?? 0)) / Math.max(seconds, 1e-3), -5, 5),
      );
      const reach = 0.11 * look.pointerSize;
      const grip = now.near * Math.min(look.pointerPull, 2) * (1 - 0.6 * look.highlight);
      clock(seconds, (share) => {
        if (grip > 0.02 && Math.hypot(...run) > 0.02) {
          const [x = 0, y = 0] = here.map(
            (to, i) => (from[i] ?? 0) + (to - (from[i] ?? 0)) * share,
          );
          for (let i = 0; i < columns * rows; i++) {
            const dx = ((i % columns) - rim) / fine + (net.moved[i * 2] ?? 0) - x;
            const dy = (Math.floor(i / columns) - rim) / fine + (net.moved[i * 2 + 1] ?? 0) - y;
            const near = Math.exp(-(dx * dx + dy * dy * 0.35) / (reach * reach)) * grip;
            if (near < 0.01) continue;
            for (const [j, pace] of run.entries()) {
              const at = i * 2 + j;
              const old = net.speed[at] ?? 0;
              net.speed[at] = old + (pace * 0.8 - old) * Math.min(1, near * 0.35);
            }
          }
        }
        net.step(spring, 0.22);
      });
      last = here;
      sheet.put(net.moved, columns, rows);
      return {
        // Never closer than the eye can part them.
        lines: Math.round(Math.min(look.lines / look.scale, (broad * 2 * height) / 6)),
        pieces: Math.round(150 / (1 + eased * 0.35)),
        uniforms: { uNet: 0, uNetSize: [columns, rows, fine, rim + 0.5] },
      };
    },
    release: sheet.release,
  };
});
