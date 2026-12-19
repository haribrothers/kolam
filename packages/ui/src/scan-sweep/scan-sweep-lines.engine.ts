// A field of hairlines that a scan lights one after another. Each line is a thin strip bent into
// place, so it stays crisp; under them lies the soft light of the scan, cut by a screen's lines.
import { shaderProgram } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { heading, opens, scanColors, scanInk } from "./scan-sweep.engine";
import type { ScanSweepLook } from "./styles";

const steps = 150;

// uTurn: along the lines. uField: how many lines, their gap, lines from one scan to the next, the
// line it is at. uWave: count, height, which way the pointer moves them, which way the scan runs.
const kit = `
uniform vec2 uTurn;
uniform vec4 uField, uWave;
uniform float uOpen, uLine, uTrailing, uFringe, uScreen;
float bell(float x) { return exp(-x * x); }
float wide() { return uResolution.x / uResolution.y; }
// How hot the line i is: 1 as the scan reaches it, then cooler with every line the scan goes on.
vec2 heat(float i) {
  float behind = mod(uWave.w * (uField.w - i) + 0.9, uField.z) - 0.9;
  float long_ = 2.0 + 12.0 * uTrailing;
  float tail = pow(clamp(1.0 - max(behind, 0.0) / long_, 0.0, 1.0), 1.5);
  float first = smoothstep(-0.9, -0.05, behind);
  return vec2(tail * first, first * exp(-max(behind, 0.0) * max(behind, 0.0) * 1.5));
}
// How far a line is bent from straight, in gaps between lines.
float swell(float u, float i) {
  float t = uTime * 0.35;
  float a = u * uWave.x * 2.6;
  return 0.62 * uWave.y * (sin(a + i * 0.24 + t) + 0.45 * sin(a * 1.9 - i * 0.37 - t * 0.8 + 1.0) + 0.2 * sin(a * 3.7 + i * 0.6 + t * 1.4));
}
// The screen's still, fine lines, three pixels apart.
float screen(float y) { return 1.0 - uScreen * 0.75 * smoothstep(0.35, 0.65, abs(fract(y / (3.0 * max(uPx, 0.67))) - 0.5) * 2.0); }
`;

const wash = `${lightFragment}${kit}${scanInk}
void main() {
  vec2 p = at() - vec2(0.5 * wide(), 0.5);
  float v = dot(p, vec2(-uTurn.y, uTurn.x));
  float i = v / uField.y + 0.5 * (uField.x - 1.0);
  i -= swell(dot(p, uTurn), i);
  i -= swell(dot(p, uTurn), i) - swell(dot(p, uTurn), i + swell(dot(p, uTurn), i));
  vec2 h = heat(i);
  vec2 d = at() - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  float side = 1.0 - 0.6 * pow(abs(dot(p, uTurn)) / (0.5 * (abs(uTurn.x) * wide() + abs(uTurn.y))), 2.0);
  add(uColors[1], (0.07 * h.x + 0.09 * h.y) * side * screen(gl_FragCoord.y) * uOpen + 0.05 * near);
  done();
}`;

const place = `${lightKit}${kit}
out vec4 vHeat;
out vec3 vAcross;
float lit;
// Where the line v (across) is at u (along).
vec2 bent(float u, float v, float i) {
  v += swell(u, i) * uField.y;
  vec2 hand = uPointer.xy - vec2(0.5 * wide(), 0.5);
  vec2 d = vec2(u, v) - vec2(dot(hand, uTurn), dot(hand, vec2(-uTurn.y, uTurn.x)));
  float near = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  // Round the pointer the lines bend apart, or are drawn together.
  if (uWave.z > 0.0) v += d.y / sqrt(d.y * d.y + 0.0012) * near * 0.55 * max(uReach - abs(d.y), 0.0);
  else v -= d.y * near * 0.8;
  lit = near;
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    vec2 from = uWaves[k].xy - vec2(0.5 * wide(), 0.5);
    vec2 w = vec2(u, v) - vec2(dot(from, uTurn), dot(from, vec2(-uTurn.y, uTurn.x)));
    float ring = bell((length(w) - uWaves[k].z * 0.62) / 0.055) * exp(-uWaves[k].z * 0.7);
    lit += 1.3 * ring;
    v += ring * 0.014 * sign(w.y);
  }
  return vec2(u, v);
}
void main() {
  float i = float(gl_InstanceID);
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float half_ = 0.5 * (abs(uTurn.x) * wide() + abs(uTurn.y)) + 0.02;
  float u = (float(gl_VertexID / 2) / ${steps}.0 * 2.0 - 1.0) * half_;
  float v = (i - 0.5 * (uField.x - 1.0)) * uField.y;
  vec2 next = bent(u + 0.01, v, i);
  vec2 p = bent(u, v, i);
  vec2 h = heat(i);
  float middle = 1.0 - 0.55 * pow(abs(u / half_), 2.0);
  h *= mix(middle, 1.0, 0.45) * (0.86 + 0.14 * sin(u * 5.0 + i * 1.7 + uTime));
  // At the start it draws itself along with the first scan.
  h *= uOpen;
  vHeat = vec4(h, lit, uOpen * middle);
  // The line's half width in pixels, thicker the hotter it is, with room for its fringe.
  float w = 0.5 * uLine * uPx * (1.0 + 2.2 * h.y + 0.5 * h.x + 0.6 * min(lit, 1.0));
  float room = max(w, 0.5) + 1.5 + 2.5 * uPx * uFringe * h.y;
  vAcross = vec3(side * room, max(w, 0.5), min(2.0 * w, 1.0));
  vec2 d = normalize(next - p);
  p += vec2(-d.y, d.x) * side * room / uResolution.y;
  vec2 s = uTurn * p.x + vec2(-uTurn.y, uTurn.x) * p.y;
  gl_Position = vec4(s.x / wide() * 2.0, -s.y * 2.0, 0, 1);
}`;
const paint = `${lightFragment}${kit}${scanInk}
in vec4 vHeat;
in vec3 vAcross;
float cover_(float x) { return clamp(vAcross.y + 0.5 - abs(x), 0.0, 1.0) * vAcross.z; }
void main() {
  float x = vAcross.x;
  float lit = min(vHeat.z, 1.0);
  float line = cover_(x);
  float hot = max(vHeat.y, 0.75 * lit);
  float warm = max(vHeat.x, lit);
  // Each cools from white through the lit colour to the resting one.
  vec3 hue = mix(mix(uColors[0], uColors[1], clamp(warm * 3.5, 0.0, 1.0)), uColors[2], hot);
  add(hue, line * (0.17 * vHeat.w + 1.25 * warm * (0.4 + 0.6 * warm)) * screen(gl_FragCoord.y));
  // The hottest line parts into two thin colours at its sides.
  float far = (vAcross.y + 1.1 * uPx) * uFringe;
  float edge = max(cover_(x - far) - line, 0.0), other = max(cover_(x + far) - line, 0.0);
  add(uColors[1].gbr * 0.9 + 0.1, edge * vHeat.y * 0.8);
  add(uColors[1].rbg * 0.9 + 0.1, other * vHeat.y * 0.8);
  if (uDark > 0.5) o = vec4(uSum, 0);
  else done();
}`;

const paintLines = (gl: WebGL2RenderingContext) => {
  const under = shaderProgram(gl, wash);
  const lines = shaderProgram(gl, paint, place);
  if (!under || !lines) return undefined;
  return {
    colors: scanColors,
    paint({ now, scene, use, cover, sheet }: LightFrame<ScanSweepLook>) {
      const { settings: look, palette, width, height, still } = scene;
      const wide = width / height;
      const angle = { vertical: 0, horizontal: Math.PI / 2, diagonal: -0.6 }[look.direction];
      const turn = [Math.cos(angle), Math.sin(angle)] as const;
      const gap = look.scale / 0.9 / look.density / 17;
      const tall = Math.abs(turn[1]) * wide + Math.abs(turn[0]);
      const many = Math.min(120, Math.ceil(tall / gap) + 1);
      const values = {
        uTurn: turn,
        uField: [
          many,
          gap,
          Math.max(6, many * look.scanGap),
          now.time * look.scanSpeed * 0.28 * many,
        ],
        uWave: [
          look.waveCount,
          look.waveHeight,
          look.pointerEffect === "part" ? 1 : -1,
          heading(look),
        ],
        uOpen: still || !look.entrance ? 1 : Math.min(1, now.age / opens),
        uLine: look.lineWidth,
        uTrailing: look.trail,
        uFringe: look.fringe,
        uScreen: look.screenLines,
      };
      use(under, values);
      cover(sheet);
      use(lines, values);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (steps + 1) * 2, many);
    },
    release() {
      under.release();
      lines.release();
    },
  };
};

/** Draws the lines style, or nothing without WebGL2. */
export const createLines = (canvas: HTMLCanvasElement) =>
  lightPainter<ScanSweepLook>(canvas, paintLines, { rest: 22.4, wave: 2.6 });
