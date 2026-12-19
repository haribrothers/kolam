// The land seen from a hillside: rows of points run out to the horizon, each lifted to its height.
// What is in front hides what is behind, though only the lines are drawn.
import { contourPainter } from "./contour-lines.engine";

// uView: how high the eye is, how high the horizon is in the box, the nearest row and the farthest.
// uForm: elevation, lean. A place on the screen meets the land at `reach(s)`.
const place = `
uniform vec4 uView;
uniform vec2 uForm;
const float LENS = 0.95;
vec3 reach(vec2 s) {
  s = vec2(s.x - 0.5 * uResolution.x / uResolution.y, 0.5 - s.y);
  float z = clamp(LENS * (uView.x - 0.22 * uForm.x) / max(uView.y - s.y, 0.04), uView.z * 1.15, uView.w * 0.6);
  return vec3(s.x * z / LENS, z, z * uReach * 1.1);
}
float tall(vec2 p) {
  // A valley opens down the middle, and the mountains stand at its sides and far end.
  float far = smoothstep(uView.z, uView.z + 6.0, p.y);
  float side = smoothstep(0.15, 1.5, abs(p.x) / (0.6 + 0.34 * p.y));
  return (0.62 + 0.3 * side + 0.45 * far) * smoothstep(-0.4, 1.3, p.y - uView.z);
}
void main() {
  vec2 at = vec2(gl_VertexID % (int(uCells.x) + 1), gl_VertexID / (int(uCells.x) + 1)) / uCells;
  float aspect = uResolution.x / uResolution.y;
  float z = uView.z * pow(uView.w / uView.z, pow(at.y, 0.85));
  float lean = uForm.y * (uPointer.x / aspect - 0.5) * min(uPointer.z, 1.0);
  vec2 p = vec2((at.x - 0.5) * (aspect * z / LENS * 1.12 + 1.2), z);
  p.x += lean * 0.5;
  float h = land(p * 1.25);
  float light = 0.0;
  float lift = 0.0;
  vec3 hand = reach(uPointer.xy);
  float near = touch(p - hand.xy, hand.z) * uPointer.z;
  for (int i = 0; i < 8; i++) {
    if (uTrail[i].z <= 0.0) continue;
    vec3 spot = reach(uTrail[i].xy);
    near = max(near, touch(p - spot.xy, spot.z * 0.8) * uTrail[i].z * uTouch.y);
  }
  if (uTouch.x == 0.0) lift += near * 0.42;
  light += near * (uTouch.x == 1.0 ? 0.5 : 1.0);
  for (int i = 0; i < 3; i++) {
    float age = uWaves[i].z;
    if (age <= 0.0) continue;
    vec3 spot = reach(uWaves[i].xy);
    float d = distance(p, spot.xy);
    if (uTouch.z > 0.5) {
      float swell = touch(p - spot.xy, spot.z * 1.5) * smoothstep(0.0, 0.5, age) * smoothstep(3.2, 1.0, age);
      lift += swell * 0.6;
      light += swell;
    } else {
      float ring = exp(-pow((d - age * (0.8 + spot.y * 0.42)) / (0.1 + 0.08 * spot.y), 2.0)) * exp(-age * 0.6) * smoothstep(3.2, 2.4, age);
      light += ring * 2.6;
      lift += ring * 0.12;
    }
  }
  float rise = smoothstep(0.0, 1.0, uDraw * 1.5 - 0.5 * at.y);
  float y = (h * tall(p) + lift * smoothstep(0.0, 0.8, z - uView.z * 0.7)) * uForm.x * rise;
  vec2 s = vec2((p.x - lean) * LENS, uView.y * z + LENS * (y - uView.x));
  gl_Position = vec4(s.x * 2.0 / aspect, s.y * 2.0, z - 2.0 * uView.z * 0.5, z);
  vLand = vec4(y / 1.1, light, at.y, land(hand.xy * 1.25) * tall(hand.xy) * uForm.x / 1.1);
  vPlace = vec3(p.x / uLand.x + uDrift.x, p.y / uLand.x + uDrift.y, touch(p - hand.xy, hand.z * 3.0) * min(uPointer.z, 1.0));
}`;

// uAir: haze, depth blur and the marks on the land (1 a plus, 2 a dot).
const paint = `
uniform vec4 uAir;
void main() {
  float off = vLand.z;
  float blurred = uAir.y * smoothstep(0.45, 1.0, off);
  float line = stroke(1.0 + 2.2 * blurred) * (1.0 - 0.45 * blurred);
  // Light falls from the left and behind, so each hill has a bright side and a dark one.
  vec2 slope = vec2(dFdx(vLand.x), dFdy(vLand.x)) / max(length(vec2(dFdx(vLand.x), dFdy(vLand.x))), 1e-6);
  float lit = 0.62 + 0.38 * dot(slope, normalize(vec2(0.8, -0.6)));
  float high = smoothstep(0.02, 0.85, vLand.x);
  vec3 hue = ramp(high);
  float air = exp(-uAir.x * 3.2 * off * off);
  float light = (0.55 + 0.6 * lit + 0.6 * high) * mix(0.75, 1.5, strong) * air;
  float touched = min(vLand.y, 2.6) + traced() * 1.5;
  if (uAir.z > 0.5) {
    vec2 g = vPlace.xy * 3.5;
    vec2 px = abs(fract(g) - 0.5) / max(fwidth(g), vec2(1e-4)) / uPx;
    float mark = uAir.z > 1.5 ? smoothstep(2.4, 1.2, length(px)) : max(step(px.x, 0.75) * step(px.y, 4.5), step(px.y, 0.75) * step(px.x, 4.5));
    line = max(line, mark * smoothstep(0.75, 0.3, off));
  }
  float sharp = smoothstep(0.0, 0.05, off);
  line *= sharp;
  if (uDark > 0.5) {
    vec3 c = hue * light * (1.0 + 1.8 * touched) + vec3(1.0, 0.96, 0.9) * (0.28 * pow(high, 3.0) * lit * air + 0.45 * touched);
    o = vec4(c * line, line);
  } else {
    float a = clamp(line * (0.35 + 0.75 * light + touched), 0.0, 1.0);
    o = vec4(mix(hue, hue * 0.55, strong * 0.6) * a, a);
  }
}`;

/** Draws the landscape, or nothing without WebGL2. */
export const createLandscape = (canvas: HTMLCanvasElement) =>
  contourPainter(canvas, place, paint, (look) => {
    const turn = Math.sin((look.tilt * Math.PI) / 180);
    const [eye, horizon] = [0.45 + 2.9 * turn ** 1.6, 0.08 + 0.72 * turn ** 2];
    const near = ((0.95 * eye) / (0.5 + horizon)) * (0.72 + 1.6 * look.nearRow);
    return {
      uView: [eye, horizon, near, near + 15],
      uForm: [look.elevation, look.lean],
      uAir: [look.haze, look.depthBlur, ["none", "plus", "dots"].indexOf(look.markers), 0],
    };
  });
