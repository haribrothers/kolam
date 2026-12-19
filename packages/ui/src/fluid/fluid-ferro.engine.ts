// Magnetic liquid: a ray is followed from each pixel down to a dark, glossy surface seen at an
// angle, whose spikes stand in rows like cells of a honeycomb. Swells roll across and raise them.
import { clamp } from "../../lib/background/background";
import { fluidKit, fluidShader } from "./fluid-shader.engine";

const fragmentShader = `${fluidKit}
uniform vec4 uShape, uMove, uCrown;
uniform vec2 uRoll;
uniform float uLean;
const float TOP = 0.34;
vec2 toFloor(vec2 at) {
  // Where a place on the screen lies on the surface.
  vec2 s = vec2(at.x - 0.5 * uResolution.x / uResolution.y, 0.5 - at.y);
  float c = cos(uLean);
  float n = sin(uLean);
  vec3 dir = vec3(s.x, -c * 2.6 + s.y * n, -n * 2.6 - s.y * c);
  vec3 eye = vec3(0.0, c * 2.6, n * 2.6);
  return eye.xz - dir.xz * eye.y / min(dir.y, -0.12);
}
float swell(vec2 p) {
  vec2 q = p * 2.3 + fromSeed() - uRoll * uTime * 0.2;
  float t = uTime * 0.22;
  q += 0.5 * uMove.x * vec2(sin(q.y * 1.3 + t), cos(q.x * 1.1 - t * 1.2));
  float a = sin(q.x * 0.9 + sin(q.y * 0.8 + t * 0.7)) * sin(q.y * 1.15 + 0.6 * sin(q.x * 0.6 - t));
  float b = sin(q.x * 1.7 - q.y * 1.2 + t * 1.4) * 0.28;
  return smoothstep(-0.28, 1.05, a + b);
}
float raised(vec2 p) {
  float h = swell(p) * uShape.y;
  vec2 d = p - uCrown.xy;
  h = max(h, uCrown.z * exp(-dot(d, d) / (uCrown.w * uCrown.w)));
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.z <= 0.0) break;
    float far = distance(p, toFloor(w.xy)) - w.z * 0.75;
    h += 0.85 * w.w * exp(-far * far / 0.02) * exp(-w.z * 1.2) * (1.0 + uMove.y * 0.6 * sin(w.z * 9.0));
  }
  return min(h, 2.0);
}
float height(vec2 p, float lift) {
  // Three waves crossing at equal angles make rows of round tips, joined by smooth valleys.
  vec2 q = (p + 0.02 * vec2(sin(p.y * 5.0 + uSeed), cos(p.x * 4.0))) * 5.4414 / uShape.x;
  float tips = cos(q.x * 1.1547) + 2.0 * cos(q.x * 0.57735) * cos(q.y);
  float spike = pow(max((tips + 1.5) / 4.5, 0.0), mix(1.2, 4.0, uShape.w));
  float beat = 1.0 + uMove.y * 0.16 * sin(uTime * 2.6 + p.x * 9.0 + p.y * 7.0);
  return min((0.06 * lift + 0.17 * lift * spike * beat) * uShape.z, TOP);
}
float box(vec2 p, vec2 at, vec2 size, float soft) {
  vec2 d = abs(p - at) - size;
  return smoothstep(soft, -soft, max(d.x, d.y));
}
// The studio: a wide soft box overhead, a strip to one side and a warm one behind.
vec3 studio(vec3 r) {
  vec3 c = uDark > 0.5 ? vec3(0.008) + uColors[1] * 0.035 : vec3(0.05);
  float up = max(r.y, 0.04);
  vec2 roof = r.xz / up;
  if (r.y > 0.0) {
    c += mix(uColors[0], vec3(1.0), 0.55) * box(roof, vec2(-0.55, -0.75), vec2(0.55, 0.22), 0.07) * 1.5;
    c += mix(uColors[1], vec3(1.0), 0.1) * box(roof, vec2(1.35, -0.2), vec2(0.28, 1.1), 0.16) * 1.15;
    c += uColors[2] * box(roof, vec2(-2.2, 0.5), vec2(0.5, 1.4), 0.35) * 0.95;
  }
  vec2 wash = roof - vec2(-0.2, -1.1);
  if (r.y > 0.0) c += mix(uColors[0], uColors[1], smoothstep(-1.5, 1.5, roof.x)) * 0.3 * exp(-dot(wash, wash) * 0.45);
  float low = smoothstep(0.45, 0.0, abs(r.y - 0.12));
  c += mix(uColors[1], uColors[2], smoothstep(0.5, -0.5, r.x)) * low * (uDark > 0.5 ? 0.16 : 0.1);
  // Tall lamps at the viewer's side, which run down the near flank of each spike as a streak.
  float round = atan(r.x, r.z);
  float tall = smoothstep(-0.55, -0.1, r.y) * smoothstep(0.95, 0.5, r.y);
  c += mix(uColors[0], vec3(1.0), 0.6) * smoothstep(0.2, 0.08, abs(round - 0.62)) * tall * 1.3;
  c += mix(uColors[1], vec3(1.0), 0.12) * smoothstep(0.42, 0.1, abs(round - 1.5)) * tall * 0.9;
  c += uColors[2] * smoothstep(0.5, 0.1, abs(round + 0.95)) * tall * 0.9;
  if (uDark < 0.5) c += vec3(1.25) * smoothstep(0.35, 0.8, r.y) * smoothstep(0.25, -0.6, r.z);
  return c;
}
float along(vec3 s, float k) {
  return k < 0.5 ? mix(s.x, s.y, k * 2.0) : mix(s.y, s.z, k * 2.0 - 1.0);
}
void main() {
  vec2 at = place();
  vec2 s = vec2(at.x - 0.5 * uResolution.x / uResolution.y, 0.5 - at.y);
  float c = cos(uLean);
  float n = sin(uLean);
  vec3 dir = normalize(vec3(s.x, -c * 2.6 + s.y * n, -n * 2.6 - s.y * c));
  dir.y = min(dir.y, -0.045);
  vec3 eye = vec3(0.0, c * 2.6, n * 2.6);
  float near = (TOP * 0.95 - eye.y) / dir.y;
  float far = -eye.y / dir.y;
  // The swell is wide next to the stretch of surface one ray can meet, so it is worked out at
  // three places along the ray and read between them.
  vec3 swells = vec3(raised((eye + dir * near).xz), raised((eye + dir * 0.5 * (near + far)).xz), raised((eye + dir * far).xz));
  float before = near;
  float t = near;
  float gap = 0.0;
  float was = 0.1;
  for (int i = 0; i < 44; i++) {
    vec3 p = eye + dir * t;
    gap = p.y - height(p.xz, along(swells, (t - near) / (far - near)));
    if (gap < 0.0) break;
    before = t;
    was = gap;
    t = min(t + max((far - near) / 44.0, gap * 0.25), far);
  }
  float lo = before;
  float hi = t;
  for (int i = 0; i < 5; i++) {
    float m = 0.5 * (lo + hi);
    vec3 p = eye + dir * m;
    if (p.y < height(p.xz, along(swells, (m - near) / (far - near)))) hi = m;
    else lo = m;
  }
  vec3 p = eye + dir * hi;
  float e = 0.0022 + 0.004 * uShape.x;
  float lift = raised(p.xz);
  float h = height(p.xz, lift);
  vec2 rise = (vec2(raised(p.xz + vec2(0.02, 0)), raised(p.xz + vec2(0, 0.02))) - lift) * e / 0.02;
  vec3 normal = normalize(vec3(height(p.xz - vec2(e, 0), lift - rise.x) - height(p.xz + vec2(e, 0), lift + rise.x), 2.0 * e,
    height(p.xz - vec2(0, e), lift - rise.y) - height(p.xz + vec2(0, e), lift + rise.y)));
  vec3 r = reflect(dir, normal);
  float open = smoothstep(0.0, 0.12, h / uShape.z) * 0.75 + 0.25;
  open = mix(1.0, open, smoothstep(0.05, 0.4, lift));
  float facing = 1.0 - max(dot(-dir, normal), 0.0);
  float shine = 0.35 + 0.65 * pow(facing, 2.5);
  vec3 col = studio(r) * shine * open;
  // Points of light, small and hard, where a tip faces a lamp.
  vec3 key = normalize(vec3(-0.5, 0.85, -0.62));
  col += mix(uColors[0], vec3(1.0), 0.7) * pow(max(dot(r, key), 0.0), 220.0) * 2.4;
  col += uColors[1] * pow(max(dot(r, normalize(vec3(0.8, 0.5, -0.15))), 0.0), 40.0) * 0.5;
  col += uColors[2] * pow(max(dot(r, normalize(vec3(-0.75, 0.3, 0.35))), 0.0), 18.0) * 0.45;
  col = 1.0 - exp(-col * 1.5);
  if (uDark < 0.5) {
    // Behind text on a light page the lamps' small glints would show as specks in the pale patch.
    float calm = 0.0;
    for (int i = 0; i < uQuietCount; i++)
      calm = max(calm, 1.0 - smoothstep(0.0, uFeather, quietDistance(gl_FragCoord.xy / uPx, uQuiet[i])));
    col *= mix(1.0, pow(min(1.0, 0.5 * uLimits.x / max(luminance(col), 1e-4)), 0.45), calm);
  }
  float away = smoothstep(1.2, 5.5, hi - near + (hi - 2.6));
  finish(col, mix(1.0, uDark > 0.5 ? 0.75 : 0.0, away));
}`;

const rolls = { none: [0, 0], down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] } as const;

/** Where a place in the box, in box heights, lies on the surface: the shader's `toFloor`. */
const onFloor = (x: number, y: number, wide: number, lean: number) => {
  const [c, n] = [Math.cos(lean), Math.sin(lean)];
  const [sx, sy] = [x - wide / 2, 0.5 - y];
  const down = Math.min(-c * 2.6 + sy * n, -0.12);
  const share = (c * 2.6) / down;
  return [-sx * share, n * 2.6 - (-n * 2.6 - sy * c) * share] as const;
};

/** Draws the ferro look, or nothing without WebGL2. */
export const createFerro = (canvas: HTMLCanvasElement) =>
  fluidShader(canvas, fragmentShader, {
    splash: 3.5,
    ease: ({ catchUp }) => catchUp,
    trial: {
      uShape: [0.125, 1, 1, 0.5],
      uMove: [0.5, 0.4, 0, 0],
      uCrown: [0, 0, 0, 1],
      uLean: 0.84,
    },
    uniforms(look, { width, height }, { x, y, near }) {
      const lean = (clamp(look.tilt, 5, 74) * Math.PI) / 180;
      const [across, away] = onFloor(x, y, width / height, lean);
      return {
        uShape: [
          0.125 * look.scale,
          look.spikeHeight > 0 ? 1 : 0,
          Math.max(0.02, look.spikeHeight),
          look.sharpness,
        ],
        uMove: [look.turbulence, look.bounce, 0, 0],
        uRoll: rolls[look.flowTo],
        uLean: lean,
        uCrown: [
          across,
          away,
          near * look.magnetism * look.pointerPull * 1.3,
          0.3 * look.pointerSize,
        ],
      };
    },
  });
