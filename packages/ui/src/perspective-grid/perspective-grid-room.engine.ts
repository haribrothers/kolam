// A long room seen from its open end. The box is a window onto it, and the eye moves behind that
// window with the pointer, so near and far shift against each other as they would in a real one.
import { gridPainter } from "./perspective-grid.engine";

// uRoom: cells across, rows, the far wall's depth in box heights, depth of a cell. The eye is one
// height from the window; `hit` follows a ray to the first wall it meets and gives the place, with
// the wall in w: 0 sides, 1 floor or ceiling, 2 far wall.
const room = `
uniform vec4 uRoom;
vec2 half_;
vec4 hit(vec3 from, vec3 dir) {
  vec2 t = (sign(dir.xy) * half_ - from.xy) / (dir.xy + 1e-6 * step(abs(dir.xy), vec2(1e-6)));
  float far = (uRoom.z - from.z) / (dir.z + 1e-6);
  float near = min(t.x, t.y);
  if (far > 0.0 && far < near) return vec4(from + dir * far, 2);
  return vec4(from + dir * near, t.x < t.y ? 0 : 1);
}
// How dark it is at a place: in the corners, and further in.
float shade(vec4 at) {
  vec2 room2 = half_ - abs(at.xy);
  float near = uRoom.z - at.z;
  float a = at.w == 0.0 ? room2.y : room2.x;
  float b = at.w == 2.0 ? room2.y : near;
  vec2 dark = 1.0 - vec2(0.88, 0.7) * exp(-vec2(a, b) / vec2(0.17, 0.3));
  return mix(1.0, dark.x * dark.y, uLine.w) * exp(-(at.z - 1.0) * 0.75 * uLine.z);
}
void main() {
  float wide = uResolution.x / uResolution.y, px = 1.0 / uResolution.y, open = uMore.w;
  half_ = vec2(0.5 * wide, 0.5);
  vec2 p = at() - half_;
  vec2 turn = (uPointer.xy - half_) * min(uPointer.z, 1.5) * uMore.z;
  vec3 eye = vec3(turn * vec2(0.3, 0.34) + 0.03 * vec2(sin(uTime * 0.23), cos(uTime * 0.19)) * uMore.z, 1.0 - uFocus);
  vec3 dir = vec3(p - eye.xy, uFocus);
  vec4 h = hit(eye, dir);
  float t = (h.z - eye.z) / dir.z;
  // The place on its wall, and how much of the wall a pixel covers each way.
  vec2 flat_, fpx, cell = uRoom.ww;
  if (h.w == 2.0) { flat_ = h.xy + half_; fpx = vec2(t * px); cell = 2.0 * half_ / uRoom.xy; }
  else {
    vec2 d = h.w == 0.0 ? dir.xy : dir.yx;
    flat_ = vec2((h.w == 0.0 ? h.y + half_.y : h.x + half_.x), h.z - 1.0);
    fpx = t * px * vec2(length(vec2(1.0, d.y / d.x)), dir.z / abs(d.x));
    cell.x = h.w == 0.0 ? 1.0 / uRoom.y : wide / uRoom.x;
  }
  vec2 wide_ = vec2(uLine.x * mix(0.65, 1.3, clamp(1.0 / h.z, 0.0, 1.0)));
  vec2 n = net(flat_, cell, fpx, wide_);
  float dark = shade(h), touch = 0.0;
  vec4 hand = hit(eye, vec3(uPointer.xy - half_ - eye.xy, uFocus));
  vec3 d = (h.xyz - hand.xyz) / (uReach * 1.25 * hand.z);
  touch = exp(-dot(d, d)) * uPointer.z;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0)
    touch += 1.7 * ring(distance(h.xyz, hit(eye, vec3(uWaves[i].xy - half_ - eye.xy, uFocus)).xyz), uWaves[i].z);
  touch = min(touch, 1.7);
  vec2 s = scanned(h.z);
  float shown = smoothstep(0.0, 0.35, open * (uRoom.z + 0.4) - h.z + 1.0);
  // The far wall takes the light of the frame as it comes close.
  float close = h.w == 2.0 ? 0.55 : 1.0;
  float face = 0.085 * dark * dark * uLine.w + 0.006;
  float light = n.x * (dark * 0.85 + 0.05) + face + (0.11 * s.y * s.y + 0.03 * s.y + n.x * 1.0 * s.y) * close + touch * (0.14 + 0.95 * n.x);
  float hot = (s.x * 0.95 + n.x * s.y * 0.3) * close + n.x * touch * 0.45;
  if (uMore.y > 0.0) {
    // Points at the crossings, which the light wakes as it passes.
    vec2 id = floor(flat_ / cell + 0.5);
    float own = rnd(ivec3(id, int(h.w) * 2 + (h.x + h.y > 0.0 ? 1 : 0) + int(uSeed) * 8));
    float shine = pow(0.5 + 0.5 * sin(uTime * (1.0 + own * 1.5) + own * 40.0), 5.0) * step(0.55, own);
    hot += n.y * shine * (0.5 * dark + 1.8 * s.y + 1.0 * touch);
  }
  vec3 hue = mix(uColors[0], uColors[1], clamp(s.y * 1.3 + s.x, 0.0, 1.0));
  hue = mix(hue, uColors[2], clamp(touch, 0.0, 1.0));
  if (h.w == 1.0 && h.y > 0.0 && uMore.x > 0.0) {
    // The floor is polished: it shows the walls above it, softer the further they are.
    vec4 m = hit(h.xyz - vec3(0, 1e-4, 0), vec3(dir.x, -dir.y, dir.z));
    vec2 sm = scanned(m.z);
    float off = uMore.x * 0.6 * exp(-1.6 * (half_.y - m.y));
    light += off * (sm.y * sm.y * 0.5 + 0.14 * shade(m));
    hot += off * sm.x * 0.95;
    hue = mix(hue, uColors[1], clamp(off * (sm.x + sm.y), 0.0, 1.0));
  }
  lit(hue, light * shown, hot * shown);
}`;

/** The depth of the far wall: at the usual 3 it is a third as wide as the box. */
const far = (depth: number) => 1 + 2 * depth;

export const createRoom = gridPainter(
  room,
  (look) => [0.95, far(look.depth) + 0.12],
  (look, wide) => {
    // Whole cells on every wall, so the lines meet in the corners.
    const across = Math.max(2, Math.round((look.cells * 1.5) / look.scale));
    const rows = Math.max(1, Math.round(across / wide));
    const deep = far(look.depth) - 1;
    return { uRoom: [across, rows, deep + 1, deep / Math.max(1, Math.round(deep * rows))] };
  },
  // Half way through a scan, whether one comes every 4 s or every 6 s.
  13.4,
);
