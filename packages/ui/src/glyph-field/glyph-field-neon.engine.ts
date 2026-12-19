// A cloud of lit glyphs floating in deep space. Each is a small flat sheet facing the reader: near
// ones are large and sharp, and the rest grow smaller, softer and dimmer the farther they are.
import { shaderProgram } from "../../lib/background/background";
import { lightFragment, lightKit } from "../../lib/light-pass/light-pass";
import { type GlyphStyle, glyphKit, glyphPainter } from "./glyph-field.engine";

/** Glyphs at density 1, and how many copies of each a full trail has. */
const count = 1100;
const full = 5;

// A burst opens from the click, reaching the near glyphs first and then those deeper in.
// uCloud: depth, tilt, turn, sway. uHow: change, glyph size, echo's step.
const place = `${lightKit}
uniform vec4 uCloud, uHow, uWord;
uniform float uReal, uScale, uGlyphs, uTwinkle, uRoom, uScramble, uTrails;
uniform int uCopies;
out vec2 vQ;
out vec4 vInk;
flat out int vGlyph;
out float vSoft;
void main() {
  int id = gl_InstanceID / uCopies;
  float echo = float(gl_InstanceID % uCopies);
  vec2 q = vec2(gl_VertexID % 2, gl_VertexID / 2) - 0.5;
  float aspect = uResolution.x / uResolution.y;
  int kind = int(uSeed);
  vec4 own = vec4(rnd(ivec3(id, 1, kind)), rnd(ivec3(id, 2, kind)), rnd(ivec3(id, 3, kind)), rnd(ivec3(id, 4, kind)));
  float t = uTime - echo * uHow.z;
  // Thick in the middle and thin at its rim, with every glyph floating about its own place.
  vec3 p = own.xyz * 2.0 - 1.0;
  p *= vec3(1.35 * aspect, 1.05, 1.5 * uCloud.x + 0.02) * uScale;
  p += uCloud.w * 0.3 * vec3(sin(t * 0.5 + own.w * 40.0), sin(t * 0.43 + own.x * 40.0), cos(t * 0.37 + own.y * 40.0));
  float a = uCloud.z * t * 0.22;
  p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
  float b = uCloud.y + 0.04 * sin(t * 0.2);
  p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy;
  p.yz = mat2(cos(0.22), sin(0.22), -sin(0.22), cos(0.22)) * p.yz;
  float deep = p.z + 2.1 + uCloud.x * 0.55;
  float near = 1.7 / max(deep, 0.35);
  vec2 s = p.xy * near + vec2(0.5 * aspect, 0.5);
  float burst = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = s - uWaves[i].xy;
    float age = max(uWaves[i].z - 0.12 * max(deep - 1.0, 0.0), 0.0);
    float far = (length(d) - age * 0.8) / 0.13;
    float push = exp(-far * far - age * 0.8) * smoothstep(0.0, 0.08, age);
    s += normalize(d + 1e-4) * 0.16 * push * near;
    burst += push;
  }
  vec2 d = s - uPointer.xy;
  float close = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  s += d * close * 0.35 * near;
  vec2 gap = max(uWord.xy - s, s - uWord.zw);
  float open = 1.0 - 0.94 * uRoom * smoothstep(0.1, -0.01, max(gap.x, gap.y));
  int turn = int(uTime * uHow.x * (0.3 + 1.6 * own.w) + own.x * 20.0);
  if (close * uScramble > own.y * 0.7) turn = int(uReal * 9.0 + own.x * 9.0);
  vGlyph = int(rnd(ivec3(id, turn, 7)) * (uGlyphs - 0.01));
  // It is in focus a little in front of the middle; what is much nearer is out of it again.
  float blur = smoothstep(0.95, 0.35, near) * 2.6 + smoothstep(2.1, 3.4, near) * 4.0;
  float size = uHow.y * near * (0.75 + 0.6 * own.z + 0.9 * min(burst, 1.0)) * (1.0 + blur * 0.12);
  float beat = 1.0 + uTwinkle * 0.5 * sin(uTime * (0.8 + 2.0 * own.x) + own.y * 40.0);
  float fade = smoothstep(0.35, 0.8, deep) * mix(1.0, 0.5, smoothstep(1.0, 0.4, near)) / (1.0 + 0.18 * blur);
  float light = fade * beat * open * (1.0 + 1.6 * close + 2.0 * burst) * (echo > 0.0 ? uTrails * 0.62 * (1.0 - echo / float(uCopies)) : 1.0);
  vec2 at = s + q * size;
  gl_Position = vec4(at.x / aspect * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
  vQ = q;
  vSoft = max(0.0, log2(64.0 / max(1.0, size * uResolution.y))) * 0.75 + blur;
  vInk = vec4(uColors[int(own.w * uCount * 0.999)], light);
  vInk.rgb = mix(vInk.rgb, vec3(1), min(close + burst, 1.0) * 0.45 * uDark);
}`;

const paint = `${lightFragment}${glyphKit}
uniform float uFringe;
in vec2 vQ;
in vec4 vInk;
flat in int vGlyph;
in float vSoft;
void main() {
  // A glyph far out of focus fades before it meets the edge of its sheet.
  vec2 rim = abs(vQ);
  float round = mix(1.0, smoothstep(0.5, 0.2, max(rim.x, rim.y)), smoothstep(2.5, 4.0, vSoft));
  vec3 ink = vec3(glyphAt(vGlyph, vQ, vSoft));
  if (uFringe > 0.0) {
    ink.r = glyphAt(vGlyph, vQ + vec2(uFringe * 0.09, 0.0), vSoft);
    ink.b = glyphAt(vGlyph, vQ - vec2(uFringe * 0.09, 0.0), vSoft);
  }
  ink *= round;
  if (uDark > 0.5) {
    vec3 core = vec3(1) * pow(ink.g, 3.0) * max(1.4 - vSoft * 0.35, 0.0) * 0.4;
    o = vec4((vInk.rgb * 1.25 * ink + core) * vInk.a, 0);
  } else {
    float a = min(ink.g * vInk.a * 1.15, 1.0);
    o = vec4(vInk.rgb * (1.0 - 0.7 * (ink.g - ink)) * a, a);
  }
}`;

const style = (gl: WebGL2RenderingContext): GlyphStyle | undefined => {
  const program = shaderProgram(gl, paint, place);
  if (!program) return undefined;
  return {
    paint({ use, scene, eased }, shared) {
      const { settings: look, height, coarse, palette } = scene;
      // Fewer on a touch screen, and on a computer that can't keep up.
      const many = Math.round((count * look.density ** 2 * (coarse ? 0.6 : 1)) / (1 + eased * 0.3));
      const copies = look.trails === 0 ? 1 : Math.max(2, full - eased);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      use(program, {
        ...shared,
        uCloud: [look.depth, (look.tilt * Math.PI) / 180, look.turn, look.sway],
        uHow: [
          look.change,
          (look.size * 2.5) / height,
          (0.05 + look.trails * 0.16) * (full / copies),
          0,
        ],
        uCopies: copies,
        uFringe: look.fringe,
        uTrails: look.trails,
        uScramble: look.pointerScramble,
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many * copies);
      gl.disable(gl.BLEND);
    },
    release: program.release,
  };
};

/** Draws the neon style, or nothing without WebGL2. */
export const createNeon = (canvas: HTMLCanvasElement) => glyphPainter(canvas, 5, style);
