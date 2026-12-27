// Two broad neon ribbons that wind through each other in depth. Each is one strip, as tall as its
// light reaches. Where a ribbon faces the viewer it opens into a long, slanted oval, and where it
// turns away it is drawn out to a fine point.
import { lightKit } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

const steps = 240;

// uForm: thickness, core, the two bends. uMore: the second ribbon's speed, 1 when it goes the other
// way, the zoom and the angle. uShift: how far it is moved.
const place = `${lightKit}
uniform vec4 uForm, uMore;
uniform vec2 uShift;
uniform float uDraw;
out vec4 vInk;
out vec4 vLine;
out vec3 vTurn;
float bell(float x) { return exp(-x * x); }
mat2 turn() { return mat2(cos(uMore.w), sin(uMore.w), -sin(uMore.w), cos(uMore.w)); }
float aspect() { return uResolution.x / uResolution.y; }
float reach() { return (0.5 * aspect() * abs(cos(uMore.w)) + 0.5 * abs(sin(uMore.w))) / uMore.z + 0.04; }
// The middle of a ribbon, and how far it has turned: at 0 and at half a turn it faces the viewer.
vec2 path(float x, float r) {
  float t = uTime * 0.14 * (r < 0.5 ? 1.0 : uMore.x * (uMore.y > 0.5 ? -1.0 : 1.0)) + uSeed * 1.3;
  float a = x * 3.3 + t + r * 1.9 + 0.35 * sin(x * 1.7 + t * 0.6 + r * 4.0);
  // It rises where it is open and falls back where it is narrow, so every oval is slanted. The
  // second slants the other way.
  float y = (r < 0.5 ? 1.0 : -1.0) * 0.115 * uForm.z * sin(2.0 * a) + 0.05 * uForm.w * sin(x * 1.9 - t * 0.8 + r * 2.0);
  return vec2(y, a);
}
void main() {
  float r = float(gl_InstanceID % 2);
  float front = float(gl_InstanceID / 2);
  float s = float(gl_VertexID / 2) / ${steps}.0;
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float x = (s * 2.0 - 1.0) * reach();
  vec2 p = path(x, r);
  float steep = length(vec2(1.0, (path(x + 0.004, r).x - p.x) / 0.004));
  vec2 here = turn() * vec2(x, p.x) * uMore.z + uShift + 0.5 * vec2(aspect(), 1.0);
  vec2 e = here - uPointer.xy;
  float lit = exp(-dot(e, e) / (uReach * uReach * 1.4)) * min(uPointer.z, 1.5);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float off = abs(here.x - uWaves[i].x) - uWaves[i].z * 0.8;
    lit += 0.9 * bell(off / 0.16) * smoothstep(3.0, 1.5, uWaves[i].z);
  }
  lit = min(lit, 1.5);
  float face = cos(p.y);
  float open = pow(abs(face), 1.25);
  // Half the width, across the band: up to a tenth of the box.
  float w = (0.088 * uForm.x * open * (1.0 + 0.22 * lit) + 0.0022) * smoothstep(0.0, 0.12, uDraw * 1.15 - abs(s - 0.5) * 2.0);
  float halo = 0.03 + 0.35 * w;
  vInk = vec4(uColors[int(r) % int(uCount)], 0.85 + 0.15 * abs(face) + 0.15 * lit);
  // Up and down, so a wide band can't fold over itself where the ribbon bends.
  float all = (w + halo) * steep;
  vLine = vec4(side * all, w, halo, steep);
  // It shows one face and then the other: one lit in the middle, one hollow.
  vTurn = vec3(face, open, (front > 0.5 ? 1.0 : -1.0) * sin(p.y * 0.5 + r * 1.5708 + 0.8));
  here = turn() * vec2(x, p.x + side * all) * uMore.z + uShift;
  gl_Position = vec4(here.x / aspect() * 2.0, -here.y * 2.0, 0.0, 1.0);
}`;

const paint = `#version 300 es
precision highp float;
uniform float uDark;
uniform vec2 uResolution;
uniform vec4 uForm;
in vec4 vInk;
in vec4 vLine;
in vec3 vTurn;
out vec4 o;
void main() {
  // The part behind is drawn first, and the part in front over it.
  if (vTurn.z < 0.0) discard;
  float px = 1.0 / uResolution.y;
  float d = abs(vLine.x) / vLine.w;
  float w = vLine.y;
  float k = d / max(w, 1e-5);
  float body = smoothstep(w + px, w - px, d);
  float off = max(d - w, 0.0) / vLine.z;
  float halo = exp(-off * 4.0) * smoothstep(1.0, 0.4, off) * (1.0 - body);
  // Open, a lit band has its white heat down the middle, and a hollow one in the rim. Nearly
  // edge-on, both are one thin line of light.
  float hollow = smoothstep(-0.1, -0.35, vTurn.x);
  float wide = smoothstep(0.15, 0.5, vTurn.y);
  float lane = clamp(uForm.y, 0.0, 1.0);
  float middle = exp(-pow(k / (0.06 + 0.34 * lane), 2.0));
  float rim = exp(-pow((k - 0.86) / (0.03 + 0.1 * lane), 2.0));
  float core = mix(middle, rim, hollow * wide) * smoothstep(0.0, 0.15, lane) * body;
  float flesh = mix(0.5 + 0.35 * k * k, 0.1 + 0.9 * smoothstep(0.35, 0.95, k), hollow * wide) * body;
  if (uDark > 0.5) {
    vec3 hue = vInk.rgb * mix(vInk.rgb, vec3(1), 0.1);
    vec3 c = (hue * (flesh + 0.5 * halo) * (1.0 - 0.8 * core) + mix(vInk.rgb, vec3(1), 0.7) * core * 0.75) * vInk.a;
    // The ribbon in front hides the one behind, with a thin shadow beside it.
    o = vec4(min(c, 1.0), min(body * mix(1.0, 0.75 + 0.25 * k, hollow) + 0.5 * halo, 1.0));
  } else {
    float a = min(max(flesh, core) + halo * 0.35, 1.0) * min(vInk.a, 1.0);
    o = vec4(mix(vInk.rgb, vec3(1), 0.7 * core) * a, a);
  }
}`;

const wave: EmberStyle = {
  place,
  paint,
  strips: [4, (steps + 1) * 2],
  uniforms: ({ scene: { settings: look } }) => ({
    uForm: [look.thickness, look.core, look.bend1, look.bend2],
    uMore: [
      look.speed2,
      look.opposite ? 1 : 0,
      look.zoom * look.scale,
      (look.angle * Math.PI) / 180,
    ],
    uShift: [look.offsetX, look.offsetY],
  }),
};

/** Draws the wave style, or nothing without WebGL2. */
export const createWave = (canvas: HTMLCanvasElement) => emberPainter(canvas, 2, wave);
