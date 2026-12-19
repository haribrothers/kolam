// Ribbons of fine dotted rows at different depths. Each ribbon turns about its own middle: where it
// is edge-on its rows crowd into a bright fold. One depth is sharp, and the rest blurs as it would
// in a lens.
import { clamp } from "../../lib/background/background";
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

/** The corners one speck of dust takes up in its strip. */
const corners = 6;

// uForm: ribbons, rows each, wave count, twist. uMore: roll, drift, cut ends, volume.
// uSpace: spread, recede, blur, the depth that is sharp. uLook: fold light, sparkle, how the colours
// run, pointer effect. uDot: what a row is made of, dot spacing, and the ribbon the pointer is on.
const place = `
uniform vec4 uForm, uMore, uSpace, uLook, uDot;
vec3 ribbon(float x, float v, float r) {
  float t = uTime * 0.12;
  float which = uForm.x > 1.0 ? r / (uForm.x - 1.0) : 0.5;
  float own = rnd(ivec3(int(r), 5, int(uSeed)));
  float lean = (which - 0.5) * 2.0;
  float y = 0.27 * lean * uSpace.x + 0.11 * sin(x * (0.9 + 1.1 * uForm.z) + own * 6.0 + t * (1.0 + own)) + 0.22 * lean * x;
  float a = uForm.w * (x * 1.7 + 0.7 * sin(x * 1.3 + own * 9.0)) + uMore.x * t * 2.0 + own * 6.28 + 0.9;
  if (uLook.w == 0.0) a += (toFlow(uPointer.xy).x - x) * uPointer.z * 1.6 * exp(-abs(y - toFlow(uPointer.xy).y) / uReach);
  float w = v * 0.17;
  float z = (which - 0.5) * 1.1 + uSpace.y * x * 0.35 * (lean + 0.3);
  // A ribbon has a little body: its rows do not all lie in one plane.
  float body = uMore.w * 0.05 * sin(v * 9.0 + x * 2.0 + own * 5.0);
  return vec3(x, y + w * cos(a) - body * sin(a), z + w * sin(a) + body * cos(a));
}
vec3 seen(vec3 p) {
  float near = 1.0 / max(1.0 + p.z * 0.75, 0.25);
  return vec3(p.xy * mix(near, 1.0, 0.35), near);
}
float sharpAt(float z) { return abs(z - uSpace.w); }
void main() {
  float rows = uForm.x * uForm.y;
  vec2 hand = toFlow(uPointer.xy);
  if (float(gl_InstanceID) >= rows) {
    // Dust, each speck a soft square at a depth of its own. A strip holds many: six corners each,
    // the first and the last twice, so nothing shows between one speck and the next.
    ivec3 speck = ivec3(gl_InstanceID, gl_VertexID / ${corners}, int(uSeed) * 16);
    int corner = clamp(gl_VertexID % ${corners} - 1, 0, 3);
    #define fleck(n) rnd(speck + ivec3(0, 0, n))
    vec3 p = vec3((fleck(1) * 2.0 - 1.0) * (halfway() + 0.2), (fleck(2) - 0.5) * 1.2, (fleck(3) - 0.5) * 1.7);
    p.xy += 0.05 * vec2(sin(uTime * 0.2 + fleck(4) * 40.0), cos(uTime * 0.17 + fleck(5) * 40.0));
    vec3 q = seen(p);
    vec2 d = q.xy - hand;
    q.xy += d * 0.4 * exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
    float blur = sharpAt(p.z) * uSpace.z * 13.0;
    float r = (0.5 + 0.5 * fleck(6)) * q.z * uPx + blur * 0.4 * uPx;
    vec2 k = vec2(corner / 2, corner % 2) * 2.0 - 1.0;
    vLine = vec4(k, -1.0, 0);
    float glint = 1.0 + uLook.y * 1.5 * sin(uTime * (0.8 + 2.0 * fleck(7)) + fleck(8) * 40.0);
    // It takes the colour of one of the ribbons.
    vInk = vec4(uColors[int(fleck(9) * uCount)], max(glint, 0.1) / (1.0 + blur * 0.5) * uDraw);
    put(q.xy + k * (r + 1.0) / uResolution.y);
    return;
  }
  float r = floor(float(gl_InstanceID) / uForm.y);
  float v = (mod(float(gl_InstanceID), uForm.y) + 0.5) / uForm.y * 2.0 - 1.0;
  float L = halfway() * (1.45 + 0.3 * uSpace.y) + 0.1;
  float x = (along() * 2.0 - 1.0) * L;
  vec3 p = ribbon(x, v, r);
  vec3 a = seen(p);
  vec3 b = seen(ribbon(x + 0.01, v, r));
  vec3 c = seen(ribbon(x, v + 0.03, r));
  float crowd = 1.0 / (1.0 + pow(length(c.xy - a.xy) / (0.03 * 0.17) * 3.2, 2.0));
  float lit = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    // The pulse runs along the ribbon the click was nearest to.
    vec2 from = toFlow(uWaves[i].xy);
    float best = 9.0, who = 0.0;
    for (float j = 0.0; j < uForm.x; j++) {
      float d = abs(seen(ribbon(from.x, 0.0, j)).y - from.y);
      if (d < best) { best = d; who = j; }
    }
    float off = abs(a.x - from.x) - ran(uWaves[i].z);
    if (who == r) lit += 2.2 * bell(off / (off < 0.0 ? 0.2 : 0.05)) * exp(-uWaves[i].z * 0.7);
  }
  vec2 d = a.xy - hand;
  float near = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  if (uLook.w == 1.0) { float push = near * 0.5 * sign(d.y + 1e-5) * max(uReach - abs(d.y), 0.0); a.y += push; b.y += push; }
  lit += 0.8 * near;
  float blur = max(sharpAt(p.z) - 0.07, 0.0) * uSpace.z * 22.0 * uPx;
  // Fewer, wider rows where they blur together, as no one could tell them apart.
  float skip = blur > 3.0 * uPx ? 2.0 : 1.0;
  float keep = mod(float(gl_InstanceID), skip) < 0.5 ? skip : 0.0;
  float tip = uMore.z * 1.3 * rnd(ivec3(gl_InstanceID, 2, 3));
  float a0 = smoothstep(0.0, 0.1, L * (1.0 - 0.6 * tip) - abs(x)) * smoothstep(0.0, 0.15, uDraw * (2.0 * L + 0.2) - (x + L));
  float wide = max(0.5 * uWide * uPx * a.z, 0.5);
  float hue = uLook.z < 0.5 ? (uForm.x > 1.0 ? r / (uForm.x - 1.0) : 0.0) : uLook.z < 1.5 ? x / L * 0.5 + 0.5 : v * 0.5 + 0.5;
  float white = min(crowd * 0.8 * uLook.x + 0.25 * lit, 1.0);
  vInk = vec4(mix(ramp(hue), uColors[int(uCount)], white), keep * a0 * (0.75 + 1.5 * crowd * uLook.x + lit) * mix(0.55, 1.0, clamp(a.z - 0.4, 0.0, 1.0)));
  vLine = vec4(side() * (wide + blur + 1.0), wide, blur + 0.01, x / uDot.y * 1.0 + uTime * uMore.y * 1.5 + 0.5 * mod(float(gl_InstanceID), 2.0));
  vInk.a *= thin();
  lay(a.xy, b.xy, (wide + blur + 1.0) / uResolution.y * step(0.5, keep));
}`;

const paint = `
uniform vec4 uDot, uLook;
void main() {
  if (vLine.z < 0.0) {
    float r = length(vLine.xy);
    light(vInk.rgb, 0.0, exp(-3.5 * r * r) * smoothstep(1.0, 0.8, r) * vInk.a * 1.1);
    return;
  }
  float d = abs(vLine.x);
  float soft = vLine.y + vLine.z;
  float across = vLine.z < 0.6 ? clamp(vLine.y + 0.5 - d, 0.0, 1.0) : vLine.y / soft * exp(-3.2 * d * d / (soft * soft)) * 1.3;
  float along = 1.0;
  if (uDot.x < 1.5) {
    float per = max(fwidth(vLine.w), 1e-4);
    float at = abs(fract(vLine.w) - 0.5) / per;
    float half_ = uDot.x < 0.5 ? vLine.y : 0.32 / per;
    float mark = vLine.z > 0.6 ? exp(-at * at / pow(half_ + 0.5 * vLine.z, 2.0)) : clamp((uDot.x < 0.5 ? sqrt(max(half_ * half_ - min(d * d, half_ * half_) * 0.5, 0.0)) : half_) + 0.5 - at, 0.0, 1.0);
    float share = min(2.0 * half_ * per, 1.0);
    // Out of focus, or packed closer than the pixels can show, the dots run together.
    along = mix(mark, share, smoothstep(0.3, 2.0, vLine.z * per * 3.0 + smoothstep(0.35, 0.8, per) * 3.0));
    float n = floor(vLine.w);
    along *= 1.0 + uLook.y * 0.7 * sin(uTime * 2.0 + n * 12.9 + vInk.r * 30.0);
  }
  light(vInk.rgb, 0.0, across * along * vInk.a);
}`;

/** Which ribbon the sharp depth moves to: as `ribbon()` in the shader has them, without their waves. */
const fibres = (): FlowStyle => {
  let sharp = 0;
  return {
    place,
    paint,
    strips: ({ scene: { settings: look, coarse }, eased }) => {
      const steps = [110, 92, 74, 60, 48][eased] ?? 48;
      // A little at the default, and far more at the end of the slider.
      const specks = look.dust ** 2 * (coarse ? 260 : 520);
      return [
        look.layers * look.fibresEach + Math.ceil((specks * corners) / (2 * (steps + 1))),
        steps,
      ];
    },
    uniforms: ({ now, scene: { settings: look }, seconds, fresh }) => {
      const turn = (look.angle * Math.PI) / 180;
      const y = ((now.y - 0.5) * Math.cos(turn) - (now.x - 0.9) * Math.sin(turn)) / look.scale;
      const over = clamp(y / (0.27 * look.spread) / 2, -0.5, 0.5);
      const rest = (look.focus - 0.5) * 1.1;
      const which =
        Math.round((over + 0.5) * Math.max(1, look.layers - 1)) / Math.max(1, look.layers - 1) -
        0.5;
      const aim =
        look.pointerEffect === "focus"
          ? rest + (which * 1.1 - rest) * Math.min(1, now.near * look.pointerPull)
          : rest;
      sharp = fresh ? rest : sharp + (aim - sharp) * (1 - Math.exp(-seconds * 5));
      return {
        uForm: [look.layers, look.fibresEach, look.waveCount, look.twist],
        uMore: [look.roll, look.drift, look.cutEnds, look.volume],
        uSpace: [look.spread, look.recede, look.depthBlur, sharp],
        uLook: [
          look.foldLight,
          look.sparkle,
          ["depth", "along", "across"].indexOf(look.blendColors),
          ["steer", "part", "focus"].indexOf(look.pointerEffect),
        ],
        uDot: [["dots", "dashes", "lines"].indexOf(look.fibre), 0.0115 / look.dotDensity, 0, 0],
      };
    },
  };
};

/** Draws the fibres style, or nothing without WebGL2. */
export const createFibres = (canvas: HTMLCanvasElement) => flowPainter(canvas, 5, fibres());
