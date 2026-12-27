// The land from straight above, as on a map. A lamp shines from the top left: lines on the slopes
// that face it are bright and thick and those behind are faint, so flat lines read as hills.
import { contourPainter } from "./contour-lines.engine";

const place = `
void main() {
  vec2 at = vec2(gl_VertexID % (int(uCells.x) + 1), gl_VertexID / (int(uCells.x) + 1)) / uCells;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(at.x * aspect, at.y);
  float h = land(p * 2.2);
  float light = 0.0;
  float near = touch(p - uPointer.xy, uReach) * uPointer.z;
  for (int i = 0; i < 8; i++) near = max(near, touch(p - uTrail[i].xy, uReach * 0.8) * uTrail[i].z * uTouch.y);
  if (uTouch.x == 0.0) h += near * 0.3;
  light += near * (uTouch.x == 1.0 ? 0.4 : 1.0);
  for (int i = 0; i < 3; i++) {
    float age = uWaves[i].z;
    if (age <= 0.0) continue;
    float ring = exp(-pow((distance(p, uWaves[i].xy) - age * 0.6) / 0.055, 2.0)) * exp(-age);
    light += ring * 1.6;
    h += ring * 0.06;
  }
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
  vLand = vec4(h, light, 0.0, land(uPointer.xy * 2.2));
  vPlace = vec3(p, touch(p - uPointer.xy, uReach * 2.6) * min(uPointer.z, 1.0));
}`;

const paint = `
void main() {
  vec2 slope = vec2(dFdx(vLand.x), dFdy(vLand.x));
  float steep = length(slope);
  vec2 way = slope / max(steep, 1e-7);
  float lit = dot(way, normalize(vec2(0.7, -0.72))) * 0.5 + 0.5;
  float line = stroke(mix(0.75, 2.1, lit * lit));
  // Each line is drawn round its hill, from the side it starts on.
  float turn = fract(atan(way.y, way.x) / TAU + rnd(ivec3(int(level), 1, 9)));
  line *= smoothstep(turn - 0.02, turn + 0.02, uDraw * 1.06 - 0.02);
  float high = smoothstep(0.05, 0.95, vLand.x);
  vec3 hue = ramp(high);
  float touched = min(vLand.y, 1.6) + traced() * 1.6;
  float light = mix(0.16, 1.15, pow(lit, 1.4)) * mix(0.8, 1.2, strong) + 0.25 * high;
  if (uDark > 0.5) o = vec4((hue * light * (1.0 + 1.2 * touched) + vec3(1.0, 0.96, 0.9) * (0.2 * touched + 0.2 * lit * lit * high)) * line, line);
  else {
    float a = clamp(line * (0.25 + 0.8 * light + touched), 0.0, 1.0);
    o = vec4(hue * a, a);
  }
}`;

/** Draws the map, or nothing without WebGL2. */
export const createMap = (canvas: HTMLCanvasElement) =>
  contourPainter(canvas, place, paint, () => ({}));
