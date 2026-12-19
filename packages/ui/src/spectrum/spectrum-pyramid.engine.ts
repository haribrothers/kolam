// One pyramid of light, seen through. Each pixel looks along a line that goes in by one face and
// out by another: how far it runs inside is how much light it gathers, so the sides melt into the
// dark with no outline, and the faces meet in soft edges that cross as it turns.
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uForm: height, base width, colour bands. uTurned: round its axis, tipped over.
const fragment = `
uniform vec3 uForm;
uniform vec2 uTurned;
void main() {
  float W = wide();
  vec2 p = at() - uMove - vec2(0.5 * W, 0.8);
  p /= uScale;
  p.y = -p.y;
  float B = 0.6 * W * uForm.y;
  float H = 0.76 * uForm.x * mix(0.02, 1.0, uOpen);
  float x = p.x / B;
  float y = p.y / H;
  // The line of sight, turned into the pyramid's own space: its foot is a square whose corners are
  // 1 from the middle, and its tip is at 1.
  float ca = cos(uTurned.x), sa = sin(uTurned.x), cb = cos(uTurned.y), sb = sin(uTurned.y);
  vec3 from = vec3(x, y * cb, -y * sb);
  vec3 way = vec3(0.0, sb, cb);
  from.xz = mat2(ca, sa, -sa, ca) * from.xz;
  way.xz = mat2(ca, sa, -sa, ca) * way.xz;
  float go = 0.0, leave = 0.0, near = 0.0, nears = 0.0, far = 0.0, fars = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 n = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
    float k = dot(n, way.xz) + 0.707 * way.y;
    float f = dot(n, from.xz) + 0.707 * (from.y - 1.0);
    // A face seen almost edge-on is given some slope, which softens the side of the pyramid.
    float t = -f / (sign(k) * sqrt(k * k + 0.045));
    float w = exp(clamp((k < 0.0 ? t : -t) * 4.5, -30.0, 30.0));
    // Which face it goes in by, and which it leaves by, show through each other.
    float face = (i < 2 ? 1.0 : -1.0) * (i % 2 == 0 ? 1.0 : 0.5);
    if (k < 0.0) { go += w; near += w * w * face; nears += w * w; }
    else { leave += w; far += w * w * face; fars += w * w; }
  }
  float side = near / max(nears, 1e-9) + 0.6 * far / max(fars, 1e-9);
  go = log(max(go, 1e-9)) / 4.5;
  leave = -log(max(leave, 1e-9)) / 4.5;
  float tall = clamp(1.0 - y, 0.0, 1.0);
  float run = max(leave - go, 0.0) / (1.75 * tall + 0.06);
  // However far it is tipped, the colours go through once.
  run /= pow(1.0 + run * run * run * 0.6, 0.333);
  float mid = 0.5 * (leave + go) / (tall + 0.1);
  float rise = max(p.y, 0.0);
  float body = smoothstep(0.0, 0.34, run) * smoothstep(1.02, 0.5, y) * (0.32 + 0.75 * exp(-2.1 * y));
  body *= smoothstep(-0.015, 0.03, p.y);
  // From outside in the colours follow one another; a face turned to the light is paler.
  float t = run * 1.08 - 0.06 + 0.12 * mid + 0.17 * side - 0.12 * y;
  t = uForm.z == 1.0 ? t : 1.0 - abs(1.0 - mod(t * uForm.z, 2.0));
  vec3 hue = ramp(t);
  body *= 0.8 + 0.3 * side;
  float hot = 0.0;
  vec2 d = at() - uPointer.xy;
  body *= 1.0 + 0.45 * exp(-dot(d, d) / (uReach * uReach * 2.0)) * uPointer.z;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float band = bell((y - uWaves[i].z * 0.62 + 0.05) / 0.11) * smoothstep(0.0, 0.2, uWaves[i].z);
    body *= 1.0 + 0.35 * band;
    hot += 0.22 * band;
  }
  // The bar of light at its foot.
  float e = abs(p.x) / (0.5 * W);
  float thick = mix(0.008, 0.026, uOpen) * (1.0 - 0.45 * e * e);
  float off = p.y / thick;
  float core = exp(-pow(abs(off) * 0.85, 2.6));
  float halo = off > 0.0 ? exp(-off * 0.5) : exp(off * 1.2);
  float cool = smoothstep(0.35, 1.0, e);
  vec3 foot = mix(ramp(0.8), ramp(0.55), cool);
  float bar = core * 1.15 + halo * 0.5 * (1.0 - 0.4 * cool);
  float sum = body + bar;
  float white = (core * (1.0 - cool * 0.95) + 0.15 * halo * (1.0 - cool)) * bar + hot * body;
  sum += (rnd(ivec3(gl_FragCoord.xy, 5)) - 0.5) / 160.0 * step(0.004, sum);
  lit(mix(hue, foot, bar / max(sum, 1e-4)), sum, white / max(sum, 1e-4));
}`;

const pyramid: SpectrumStyle = {
  fragment,
  uniforms({ now, scene: { settings: look, width, height } }) {
    const pull = now.near * look.pointerPull;
    const [x, y] = [now.x - width / height / 2, now.y - 0.5];
    const round = { around: 0.22, tumble: 0.13, pointer: 0, none: 0 }[look.turn] * now.time;
    return {
      uForm: [look.height, look.baseWidth, look.bands],
      uTurned: [
        // The default seed shows it with one face turned a little to the viewer.
        round + 0.5 + (look.seed - 108) * 0.7 + x * 0.9 * pull * (look.turn === "pointer" ? 2 : 1),
        (look.turn === "tumble" ? 0.5 * Math.sin(now.time * 0.31) : 0.12) + y * 0.6 * pull,
      ],
    };
  },
};

/** Draws the pyramid style, or nothing without WebGL2. */
export const createPyramid = spectrumPainter(pyramid);
