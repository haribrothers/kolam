// Two neon ribbons that curl through each other in depth. Each is one strip laid along a looping
// path: wide and hot where it comes near, and drawn out to a point at its ends.
import { lightKit } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

const steps = 260;

// uForm: thickness, core, the two bends. uMore: the second ribbon's speed, 1 when it goes the other
// way, the zoom and the angle. uShift: how far it is moved.
const place = `${lightKit}
uniform vec4 uForm, uMore;
uniform vec2 uShift;
uniform float uDraw;
out vec4 vInk;
out vec4 vLine;
float bell(float x) { return exp(-x * x); }
mat2 turn() { return mat2(cos(uMore.w), sin(uMore.w), -sin(uMore.w), cos(uMore.w)); }
float aspect() { return uResolution.x / uResolution.y; }
vec3 path(float u, float r) {
  float t = uTime * 0.16 * (r < 0.5 ? 1.0 : uMore.x * (uMore.y > 0.5 ? -1.0 : 1.0)) + uSeed * 1.3;
  float a = 6.6 * u + t + r * 2.4;
  // Where it doubles back along the box it opens into a long, hollow loop. The loops go on to the
  // very ends, where only the width fades: one that shrank away would pass through a sharp kink.
  float wide = min(0.31 * uForm.z, aspect() * 0.22);
  float x = u * (0.5 * aspect() * 0.97 - wide * 0.8) + wide * sin(a);
  float y = 0.15 * cos(a + 0.5 * uForm.w) + 0.06 * uForm.w * sin(a * 0.53 + t * 1.3 + r * 2.0);
  return vec3(x, y + (r - 0.5) * 0.05, sin(a * 0.8 + 0.9 + r * 3.1416));
}
void main() {
  float r = float(gl_InstanceID % 2);
  float front = float(gl_InstanceID / 2);
  float s = float(gl_VertexID / 2) / ${steps}.0;
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float u = s * 2.0 - 1.0;
  vec3 p = path(u, r);
  vec3 q = path(u + 0.004, r);
  vec2 d = normalize(q.xy - p.xy + 1e-6);
  vec2 on = path(u + 0.008, r).xy - q.xy;
  // How tight the bend is here: a strip wider than that would fold over itself.
  float bend = length(on) / max(abs(d.x * on.y - d.y * on.x) / max(length(on), 1e-5), 1e-3);
  vec2 here = turn() * p.xy * uMore.z + uShift + 0.5 * vec2(aspect(), 1.0);
  vec2 e = here - uPointer.xy;
  float lit = exp(-dot(e, e) / (uReach * uReach * 1.4)) * uPointer.z;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float off = abs(here.x - uWaves[i].x) - uWaves[i].z * 0.8;
    lit += 1.2 * bell(off / 0.13) * exp(-uWaves[i].z * 0.7);
  }
  // It turns as it runs, so its width comes and goes, down to a fine line.
  float body = 0.12 + 0.88 * pow(abs(sin(s * 7.5 * uForm.z + uTime * 0.1 + r * 1.9)), 1.4);
  float tail = pow(max(1.0 - u * u, 0.0), 0.8) * smoothstep(0.0, 0.12, uDraw * 1.15 - abs(u - 0.0));
  float w = 0.046 * uForm.x * body * (0.65 + 0.4 * p.z) * tail * (1.0 + 1.1 * lit) + 0.0008;
  w /= sqrt(1.0 + pow(w / (bend * 0.75), 2.0));
  float halo = w * 0.9 + 0.014 * tail;
  halo /= sqrt(1.0 + pow(halo / (bend * 0.5), 2.0));
  vInk = vec4(mix(uColors[int(r) % int(uCount)], uColors[(int(r) + 1) % int(uCount)], 0.18 * (0.5 + 0.5 * p.z)), (0.72 + 0.28 * p.z + 0.5 * lit) * smoothstep(0.0, 0.05, tail));
  vLine = vec4(side * (w + halo), w, halo, (p.z > 0.0 ? 1.0 : 0.0) == front ? 1.0 : 0.0);
  vLine.w = front > 0.5 ? p.z : -p.z;
  here = turn() * (p.xy + vec2(-d.y, d.x) * side * (w + halo)) * uMore.z + uShift;
  gl_Position = vec4(here.x / aspect() * 2.0, -here.y * 2.0, 0.0, 1.0);
}`;

const paint = `#version 300 es
precision highp float;
uniform float uDark;
uniform vec2 uResolution;
uniform vec4 uForm;
in vec4 vInk;
in vec4 vLine;
out vec4 o;
void main() {
  // The part behind is drawn first, and the part in front over it.
  if (vLine.w < 0.0) discard;
  float px = 1.0 / uResolution.y;
  float d = abs(vLine.x);
  float k = d / vLine.y;
  float body = smoothstep(vLine.y + px, vLine.y - px, d);
  float core = smoothstep(1.0, 0.2, k / max(uForm.y * 1.15, 0.05)) * step(0.001, uForm.y);
  float off = max(d - vLine.y, 0.0) / vLine.z;
  float halo = exp(-off * 4.0) * smoothstep(1.0, 0.5, off) * (1.0 - body);
  if (uDark > 0.5) {
    vec3 c = vInk.rgb * vInk.rgb * (body * 0.95 + 0.4 * halo) * (1.0 - core) * 1.15 + mix(vInk.rgb, vec3(1), 0.85) * core * body;
    // The ribbon in front hides the one behind, with a thin shadow beside it.
    o = vec4(c * vInk.a, min(body + 0.6 * halo, 1.0));
  } else {
    float a = min(body + halo * 0.35, 1.0) * min(vInk.a, 1.0);
    o = vec4(mix(vInk.rgb, mix(vInk.rgb, vec3(1), 0.72), core * body) * a, a);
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
