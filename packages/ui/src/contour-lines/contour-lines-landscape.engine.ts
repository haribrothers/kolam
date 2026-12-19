// The land seen from a hillside: rows of points run out to the horizon, each lifted to its height.
// What is in front hides what is behind, though only the lines are drawn.
import { contourPainter } from "./contour-lines.engine";

// uView: how high the eye is, the sine and cosine of how far it looks down, and how long its lens is.
// uForm: elevation, lean, and the lowest and highest place in the box that has land.
// `reach(s)` is where a place in the box meets the land, and how far that is from the eye.
const place = `
uniform vec4 uView, uForm;
vec2 sway(vec2 p, float way) {
  float a = way * uForm.y * 0.35 * (uPointer.x * uResolution.y / uResolution.x - 0.5) * min(uPointer.z, 1.0);
  return vec2(p.x + a * (p.y - 2.4), p.y - a * p.x);
}
vec3 reach(vec2 s, float up) {
  float k = min(s.y, uForm.w) / uView.w;
  float z = (uView.x - up) * (uView.z + k * uView.y) / (uView.y - k * uView.z);
  float far = z * uView.z + (uView.x - up) * uView.y;
  return vec3(s.x * far / uView.w, z, far);
}
vec3 under(vec2 s) {
  vec3 p = reach(vec2(s.x - 0.5 * uResolution.x / uResolution.y, 0.5 - s.y), 0.18 * uForm.x);
  return vec3(sway(p.xy, -1.0), p.z * uReach * 0.85);
}
void main() {
  vec2 at = vec2(gl_VertexID % (int(uCells.x) + 1), gl_VertexID / (int(uCells.x) + 1)) / uCells;
  float aspect = uResolution.x / uResolution.y;
  vec3 row = reach(vec2(0.0, mix(uForm.z, uForm.w, at.y)), 0.0);
  vec2 p = sway(vec2((at.x - 0.5) * (aspect * row.z / uView.w * 1.15 + 0.8), row.y), -1.0);
  float lift = 0.0;
  vec3 hand = under(uPointer.xy);
  float near = touch(p - hand.xy, hand.z) * uPointer.z;
  for (int i = 0; i < 8; i++) if (uTrail[i].z > 0.0) {
    vec3 spot = under(uTrail[i].xy);
    near = max(near, touch(p - spot.xy, spot.z * 0.8) * uTrail[i].z * uTouch.y);
  }
  if (uTouch.x == 0.0) lift += near * 0.36;
  float light = near * (uTouch.x == 1.0 ? 0.5 : 1.0);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    vec3 spot = under(uWaves[i].xy);
    float d = distance(p, spot.xy);
    if (uTouch.z > 0.5) {
      float swell = touch(p - spot.xy, spot.z * 1.5) * smoothstep(0.0, 0.5, age) * smoothstep(3.2, 1.0, age);
      lift += swell * 0.7;
      light += swell;
    } else {
      float ring = exp(-pow((d - age * 1.5) / 0.24, 2.0)) * exp(-age * 0.6) * smoothstep(3.2, 2.4, age);
      light += ring * 2.0;
      lift += ring * 0.1;
    }
  }
  float rise = smoothstep(0.0, 1.0, uDraw * 1.5 - 0.5 * at.y);
  float y = (land(p) * 0.6 + lift) * uForm.x * rise * smoothstep(0.3, 1.3, row.z);
  vec2 q = sway(p, 1.0);
  float far = q.y * uView.z + (uView.x - y) * uView.y;
  vec2 s = vec2(q.x, (y - uView.x) * uView.z + q.y * uView.y) * uView.w;
  gl_Position = vec4(s.x * 2.0 / aspect, s.y * 2.0, far - 0.4, far);
  vLand = vec4(y / 0.7, light, clamp((far - 2.0) / 5.0, 0.0, 1.0), uTouch.x == 1.0 ? land(hand.xy) * 0.86 * uForm.x : 0.0);
  vPlace = vec3(p / uLand.x + uDrift, touch(p - hand.xy, hand.z * 3.0) * min(uPointer.z, 1.0));
}`;

// uAir: haze, depth blur and the marks on the land (1 a plus, 2 a dot).
const paint = `
uniform vec4 uAir, uView, uLand;
void main() {
  float off = vLand.z;
  float blurred = uAir.y * smoothstep(0.45, 1.0, off);
  float line = stroke(1.0 + 2.2 * blurred) * (1.0 - 0.45 * blurred);
  // Where a hill turns out of sight a pixel covers a long strip of land, and a line would break into
  // dots. How much land it covers, beside what it would if it faced the eye, says when to ease off.
  vec2 right = dFdx(vPlace.xy), up = dFdy(vPlace.xy);
  float pixel = 1.0 / (gl_FragCoord.w * uView.w * uResolution.y * uLand.x);
  line *= smoothstep(0.04, 0.2, pixel * pixel / max(abs(right.x * up.y - right.y * up.x), 1e-9));
  // Light falls from the left and behind, so each hill has a bright side and a dark one.
  vec2 slope = vec2(dFdx(vLand.x), dFdy(vLand.x)) / max(length(vec2(dFdx(vLand.x), dFdy(vLand.x))), 1e-6);
  float lit = 0.62 + 0.38 * dot(slope, normalize(vec2(0.8, -0.6)));
  float high = smoothstep(0.1, 0.9, vLand.x);
  vec3 hue = ramp(high);
  float air = exp(-uAir.x * 3.2 * off * off);
  float light = (0.5 + 0.4 * lit + 1.1 * high) * mix(0.8, 1.5, strong) * air;
  float touched = min(vLand.y, 2.6) + traced() * 1.5;
  if (uAir.z > 0.5) {
    vec2 g = vPlace.xy * 3.5;
    vec2 px = abs(fract(g) - 0.5) / max(fwidth(g), vec2(1e-4)) / uPx;
    float mark = uAir.z > 1.5 ? smoothstep(2.4, 1.2, length(px)) : max(step(px.x, 0.75) * step(px.y, 4.5), step(px.y, 0.75) * step(px.x, 4.5));
    line = max(line, mark * smoothstep(0.75, 0.3, off));
  }
  if (uDark > 0.5) {
    vec3 c = hue * light * (1.0 + 1.5 * touched) + vec3(1.0, 0.96, 0.9) * (0.28 * pow(high, 3.0) * lit * air + 0.2 * touched);
    o = vec4(c * line, line);
  } else {
    float a = clamp(line * (0.35 + 0.75 * light + touched), 0.0, 1.0);
    o = vec4(mix(hue, hue * 0.55, strong * 0.6) * a, a);
  }
}`;

/** Draws the landscape, or nothing without WebGL2. */
export const createLandscape = (canvas: HTMLCanvasElement) =>
  contourPainter(canvas, place, paint, (look) => {
    const angle = (look.tilt * Math.PI) / 180;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    // The eye keeps its distance from the middle of the land, but never sinks in among the hills.
    const eye = Math.max(3 * sin, 0.35 + 0.35 * look.elevation);
    const lens = 1.5;
    const horizon = (16 * sin - eye * cos) / (16 * cos + eye * sin);
    return {
      uView: [eye, sin, cos, lens],
      uForm: [
        look.elevation,
        look.lean,
        -0.5 - 0.9 * look.elevation * cos + 1.4 * look.nearRow,
        Math.min(0.56, lens * horizon),
      ],
      uAir: [look.haze, look.depthBlur, ["none", "plus", "dots"].indexOf(look.markers), 0],
    };
  });
