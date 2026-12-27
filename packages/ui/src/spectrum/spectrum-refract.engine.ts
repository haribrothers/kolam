// A thin white beam through a glass prism. Where the beam goes in, how it bends inside and how the
// fan leaves are worked out once a frame from the way the prism stands; the shader only lights them.
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uBeam: where it goes in and where it comes out. uFrom: where it starts, and the fan's direction
// and half its width. uCorners: the prism's front three corners, then the back three.
const fragment = `
uniform vec4 uBeam, uFrom;
uniform vec2 uCorners[6];
uniform float uSoft, uThin;
// How far p is from a line, and how far along it, 0 to 1.
vec2 line(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  float t = dot(p - a, d) / max(dot(d, d), 1e-6);
  return vec2(length(p - a - d * clamp(t, 0.0, 1.0)), t);
}
float side(vec2 p, vec2 a, vec2 b) { return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); }
float within(vec2 p, int i) {
  vec3 s = vec3(side(p, uCorners[i], uCorners[i + 1]), side(p, uCorners[i + 1], uCorners[i + 2]), side(p, uCorners[i + 2], uCorners[i]));
  s *= sign(s.x + s.y + s.z);
  return smoothstep(0.0, 0.002, min(s.x, min(s.y, s.z)));
}
void main() {
  vec2 p = at();
  float W = wide();
  vec2 into = uBeam.xy, out_ = uBeam.zw;
  vec3 c = vec3(0);
  float white = 0.0;
  float w = uThin;
  // The beam outside the glass.
  vec2 l = line(p, uFrom.xy, into);
  float sure = smoothstep(0.0, 0.02, uOpen * 3.0 - clamp(l.y, 0.0, 1.0));
  float beam = (exp(-pow(l.x / w, 2.0)) + 0.16 * exp(-l.x / (w * 6.0))) * sure * step(l.y, 1.0);
  white += beam;
  float pulse = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0)
    pulse += bell((l.y - uWaves[i].z * 2.2) / 0.1) * step(l.y, 1.0) * exp(-l.x * l.x / (w * w * 14.0));
  white += pulse * 1.6;
  // Inside, it opens from a line into a thin wedge.
  float open = smoothstep(0.3, 0.6, uOpen);
  float front = within(p, 0), back = within(p, 3);
  float glass = max(front, back);
  vec2 d = out_ - into;
  float t = clamp(dot(p - into, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  float off = side(p, into, out_) / max(length(d), 1e-4);
  float fat = w * (1.0 + 4.5 * t);
  float inner = exp(-pow(off / fat, 2.0)) * smoothstep(0.0, 0.01, dot(p - into, d)) * step(dot(p - out_, d), 0.0) * open;
  vec3 split = ramp(clamp(off / fat * 0.32 + 0.5, 0.0, 1.0));
  c += inner * mix(vec3(1), split, t * 0.85) * 0.95;
  // The fan: clean colours side by side, with fine streaks along them.
  vec2 q = p - out_;
  float r = length(q);
  float a = atan(q.y, q.x) - uFrom.z;
  a = mod(a + 3.14159, TAU) - 3.14159;
  float s = a / uFrom.w * 0.5 + 0.5;
  float soft_ = 0.02 + 0.3 * uSoft;
  float in_ = smoothstep(-soft_ * 0.5, soft_ * 0.6, s) * smoothstep(1.0 + soft_ * 0.5, 1.0 - soft_ * 0.6, s);
  float lane = clamp(s, 0.0, 0.9999) * uCount - 0.5;
  float blend_ = smoothstep(0.5 - 0.5 * uSoft - 0.06, 0.5 + 0.5 * uSoft + 0.06, fract(lane));
  vec3 hue = mix(uColors[int(max(floor(lane), 0.0))], uColors[int(min(floor(lane) + 1.0, uCount - 1.0))], lane < 0.0 ? 0.0 : blend_);
  float fine = 0.78 + 0.44 * soft(vec2(a * 60.0, r * 1.3 - uTime * 0.25), 3) * (0.6 + 0.8 * soft(vec2(a * 170.0, r * 2.0), 4));
  float go = smoothstep(0.0, 0.12, (uOpen - 0.5) * 2.6 * W - r);
  float fan = in_ * fine * go * (0.5 + 0.75 * exp(-r * 2.4));
  fan *= smoothstep(0.0, 0.03, r);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.45) fan *= 1.0 + 1.5 * bell((r - (uWaves[i].z - 0.5) * 1.3) / 0.13) * exp(-(uWaves[i].z - 0.45) * 0.6);
  vec2 h = p - uPointer.xy;
  fan *= 1.0 + 0.55 * exp(-dot(h, h) / (uReach * uReach * 1.5)) * uPointer.z;
  c += hue * fan * (1.0 - 0.75 * front);
  // The point where it leaves burns.
  white += 0.7 * exp(-r * r / (w * w * 30.0)) * open;
  white += 0.55 * exp(-dot(p - into, p - into) / (w * w * 22.0)) * sure;
  // The glass: dim faces with a sheen, and edges that catch the light of the beam and the fan.
  float lamp = exp(-dot(p - out_, p - out_) * 34.0) + 0.6 * exp(-dot(p - into, p - into) * 40.0);
  c += (front * 0.05 + back * 0.035) * mix(vec3(1), split, 0.5) * (0.6 + 1.6 * lamp + 0.8 * soft(p * 5.0 + uTime * 0.1, 7));
  if (distance(p, (uCorners[0] + uCorners[1] + uCorners[2]) / 3.0) < 0.5)
    for (int i = 0; i < 9; i++) {
      vec2 A = uCorners[i < 3 ? i : i < 6 ? i : i - 6];
      vec2 B = uCorners[i < 3 ? (i + 1) % 3 : i < 6 ? 3 + (i - 2) % 3 : i - 3];
      float e = line(p, A, B).x;
      float power = i < 3 ? 0.75 : i < 6 ? 0.26 : 0.42;
      float shine = power * (0.55 + 1.3 * lamp);
      c += (exp(-pow(e / 0.0017, 2.0)) + 0.14 * exp(-e / 0.009)) * shine * mix(vec3(1), split, 0.45 * smoothstep(out_.x - 0.3, out_.x, p.x));
    }
  c += white;
  float m = max(c.r, max(c.g, c.b));
  float low = min(c.r, min(c.g, c.b));
  // White light has no ink of its own, so on a light ground it is drawn in the darkest tone.
  if (uDark > 0.5) o = vec4(c, 1);
  else {
    float pale = clamp(low / max(m, 1e-4), 0.0, 1.0);
    float a_ = 1.0 - exp(-2.1 * m);
    o = vec4(mix(c / max(m, 1e-4) * max(max(hue.r, hue.g), hue.b), vec3(0.1, 0.1, 0.14), pale * pale) * a_, a_);
  }
}`;

type Point = readonly [number, number];
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];
/** Where a line through `from` along `way` meets the line from `a` to `b`. */
const meet = (from: Point, way: Point, a: Point, b: Point): Point => {
  const edge: Point = [b[0] - a[0], b[1] - a[1]];
  const across = cross(way, edge) || 1e-6;
  const share = Math.min(0.9, Math.max(0.1, cross([a[0] - from[0], a[1] - from[1]], way) / across));
  return [a[0] + edge[0] * share, a[1] + edge[1] * share];
};

const refract: SpectrumStyle = {
  fragment,
  uniforms({ now, scene: { settings: look, width, height } }) {
    const wide = width / height;
    const pull = now.near * look.pointerPull;
    const reach = (now.y - 0.5) * pull;
    const t = now.time;
    const [cx, cy] = [(look.position + look.offsetX) * wide, 0.52 + look.offsetY];
    // It swings round its upright axis and rocks a little, as if it hung from a thread.
    const [yaw, roll] = [0.62 * Math.sin(t * 0.24 + 1.1), 0.13 * Math.sin(t * 0.31) - reach * 0.2];
    const size = Math.min(0.27, wide * 0.24);
    const corners = [1, -1].flatMap((near) =>
      [0, 1, 2].map((i): Point => {
        const angle = -Math.PI / 2 + (i * Math.PI * 2) / 3 + roll;
        const [x, y, z] = [size * Math.cos(angle), size * Math.sin(angle), -near * 0.1];
        const [sx, sz] = [
          x * Math.cos(yaw) - z * Math.sin(yaw),
          x * Math.sin(yaw) + z * Math.cos(yaw),
        ];
        const far = 1 / (1 + (sz - y * 0.18) * 0.9);
        return [cx + sx * far, cy + (y + sz * 0.16) * far + 0.03];
      }),
    );
    // The faces stand midway between the front and the back.
    const [top, right, left] = [0, 1, 2].map((i): Point => {
      const [a = [0, 0], b = [0, 0]] = [corners[i], corners[i + 3]];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }) as [Point, Point, Point];
    const start: Point = [-0.02, cy + 0.16 + reach * 0.75];
    const aim: Point = [
      left[0] * 0.48 + top[0] * 0.52,
      left[1] * 0.48 + top[1] * 0.52 + reach * 0.16,
    ];
    const into = meet(start, [aim[0] - start[0], aim[1] - start[1]], left, top);
    const inner: Point = [1, -0.02 - roll * 0.6 + reach * 0.35];
    const out = meet(into, inner, top, right);
    return {
      uBeam: [...into, ...out],
      uFrom: [...start, 0.2 + roll * 1.6 - reach * 0.75 + yaw * 0.08, 0.3 * look.spread],
      uCorners: corners.flat(),
      uSoft: look.softness,
      uThin: 0.0032,
    };
  },
};

/** Draws the refract style, or nothing without WebGL2. */
export const createRefract = spectrumPainter(refract);
