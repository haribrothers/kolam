// A cloud of lit glyphs floating in deep space. Each is a small flat sheet facing the reader: near
// ones are large and sharp, and the rest grow smaller, softer and dimmer the farther they are.
import { shaderProgram } from "../../lib/background/background";
import {
  bindSheets,
  lightFragment,
  lightKit,
  makeSheet,
  type Sheet,
} from "../../lib/light-pass/light-pass";
import { type GlyphStyle, glyphKit, glyphPainter } from "./glyph-field.engine";

/** Glyphs at density 1, in a box of at least so many square pixels: a smaller one has fewer. */
const count = 2600;
const room = 5e5;

// A burst opens from the click, reaching the near glyphs first and then those deeper in. A few
// glyphs flash white-hot now and then, each in its own time, and have a halo of their own: their
// sheets are larger, and `vSpark` says by how much. Toward the box's edges glyphs go missing, and
// those left are softer and split into colours.
// uCloud: depth, tilt, turn, sway. uHow: change, glyph size, roll, lens. uEdge: fringe, edge blur.
const place = `${lightKit}
uniform vec4 uCloud, uHow, uWord;
uniform vec2 uEdge;
uniform float uReal, uScale, uGlyphs, uTwinkle, uRoom, uScramble;
out vec2 vQ;
out vec4 vInk;
flat out int vGlyph;
out vec3 vSoft;
float one(int n) { return rnd(ivec3(gl_InstanceID, n, int(uSeed))); }
mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void main() {
  int id = gl_InstanceID;
  vec2 q = vec2(gl_VertexID % 2, gl_VertexID / 2) - 0.5;
  float aspect = uResolution.x / uResolution.y;
  vec4 own = vec4(one(1), one(2), one(3), one(4));
  vec3 p = own.xyz * 2.0 - 1.0;
  p *= vec3(1.5 * aspect, 1.25, 1.5 * uCloud.x + 0.02) * uScale;
  p += uCloud.w * 0.3 * vec3(sin(uTime * 0.5 + own.w * 40.0), sin(uTime * 0.43 + own.x * 40.0), cos(uTime * 0.37 + own.y * 40.0));
  p.xz = spin(uCloud.z * uTime * 0.22) * p.xz;
  p.yz = spin(uCloud.y + 0.04 * sin(uTime * 0.2)) * p.yz;
  p.xy = spin(uHow.z) * p.xy;
  // The eye stands where the middle of the cloud fills the box, whatever the lens.
  float back = uHow.w * 1.8;
  float deep = p.z + back;
  float near = back / max(deep, 0.3);
  vec2 s = p.xy * near * 0.555 + vec2(0.5 * aspect, 0.5);
  float burst = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = s - uWaves[i].xy;
    float age = max(uWaves[i].z - 0.12 * max(1.4 - near, 0.0), 0.0);
    float far = (length(d) - age * 0.8) / 0.13;
    float push = exp(-far * far - age * 0.8) * smoothstep(0.0, 0.08, age);
    s += normalize(d + 1e-4) * 0.16 * push * min(near, 2.0);
    burst += push;
  }
  vec2 d = s - uPointer.xy;
  float close = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  s += d * close * 0.35 * min(near, 2.0);
  vec2 gap = max(uWord.xy - s, s - uWord.zw);
  float open = 1.0 - 0.94 * uRoom * smoothstep(0.1, -0.01, max(gap.x, gap.y));
  int turn = int(uTime * uHow.x * (0.3 + 1.6 * own.w) + own.x * 20.0);
  if (close * uScramble > own.y * 0.7) turn = int(uReal * 9.0 + own.x * 9.0);
  vGlyph = int(rnd(ivec3(id, turn, 7)) * (uGlyphs - 0.01));
  float rim = smoothstep(0.55, 1.15, length((s / vec2(aspect, 1.0) - 0.5) * 2.0));
  // It is in focus round the middle; what is much nearer or farther is out of it.
  float blur = smoothstep(0.95, 0.45, near) * 2.2 + smoothstep(1.7, 3.2, near) * 3.5 + rim * uEdge.y * 3.0;
  float spark = id % 32 == 0 ? max(pow(max(sin(uTime * (0.5 + 0.5 * own.w) + own.x * 40.0), 0.0), 6.0) - 0.05, 0.0) : 0.0;
  float size = uHow.y * clamp(near, 0.72, 3.0) * (0.75 + 0.6 * own.z + 0.9 * min(burst, 1.0)) * (1.0 + blur * 0.12);
  vSoft = vec3(max(0.0, log2(64.0 / max(1.0, size * uResolution.y))) * 0.6 + blur, uEdge.x * (0.4 + 2.0 * rim), spark);
  float beat = 1.0 + uTwinkle * 0.5 * sin(uTime * (0.8 + 2.0 * own.x) + own.y * 40.0);
  float fade = smoothstep(0.3, 0.7, deep / uHow.w) * mix(1.0, 0.45, smoothstep(1.0, 0.4, near)) / (1.0 + 0.2 * blur);
  fade *= step(rim * 0.75, fract(own.w * 7.0)) * (1.0 - 0.35 * rim);
  if (spark > 0.0) size = min(size, uHow.y * 1.5) * 6.0;
  vInk = vec4(uColors[int(own.w * uCount * 0.999)], fade * beat * open * (1.0 + 1.4 * close + burst + spark));
  vInk.rgb = mix(vInk.rgb, vec3(1), min(close + 0.4 * burst + spark, 1.0) * 0.5 * uDark);
  // One that can't be seen takes up no pixels.
  vec2 at = s + q * size * step(0.02, vInk.a);
  gl_Position = vec4(at.x / aspect * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
  vQ = q * (spark > 0.0 ? 6.0 : 1.0);
}`;

const paint = `${lightFragment}${glyphKit}
in vec2 vQ;
in vec4 vInk;
flat in int vGlyph;
in vec3 vSoft;
void main() {
  // A glyph far out of focus fades before it meets the edge of its sheet.
  vec2 rim = abs(vQ);
  float round = mix(1.0, smoothstep(0.5, 0.2, max(rim.x, rim.y)), smoothstep(2.5, 4.0, vSoft.x));
  vec3 ink = vec3(glyphAt(vGlyph, vQ, vSoft.x));
  if (vSoft.y > 0.05) {
    ink.r = glyphAt(vGlyph, vQ + vec2(vSoft.y * 0.09, 0.0), vSoft.x);
    ink.b = glyphAt(vGlyph, vQ - vec2(vSoft.y * 0.09, 0.0), vSoft.x);
  }
  ink *= round;
  float halo = vSoft.z * 0.4 * exp(-dot(vQ, vQ) * 0.9) * smoothstep(3.0, 2.0, length(vQ));
  if (uDark > 0.5) {
    float core = pow(ink.g, 3.0) * (max(1.4 - vSoft.x * 0.35, 0.0) * 0.35 + 0.6 * vSoft.z);
    o = vec4((vInk.rgb * (1.3 * ink + halo) + core) * vInk.a, 0);
  } else {
    float a = min((ink.g * 1.2 + halo * 0.5) * vInk.a, 1.0);
    o = vec4(vInk.rgb * (1.0 - 0.7 * (ink.g - ink)) * a, a);
  }
}`;

// The trail: what was there a moment ago, dimmer and a little wider, or what is there now. Kept on
// a small sheet, it is one soft streak rather than a row of glyphs.
const trailShader = `#version 300 es
precision highp float;
uniform sampler2D uBefore, uNow;
uniform vec2 uSize, uKeep;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  o = vec4(0);
  if (uKeep.x > 0.0) for (int i = 0; i < 4; i++) o += 0.25 * texture(uBefore, uv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * 0.8 / uSize);
  o = max(o * uKeep.x - 0.004, texture(uNow, uv) * uKeep.y);
}`;

const style = (gl: WebGL2RenderingContext): GlyphStyle | undefined => {
  const program = shaderProgram(gl, paint, place);
  const trail = shaderProgram(gl, trailShader);
  if (!program || !trail) return undefined;
  let tails: Sheet[] = [];
  return {
    paint({ use, scene, eased, sheet, seconds, fresh, cover }, shared) {
      const { settings: look, width, height, coarse, palette } = scene;
      // Fewer on a touch screen, and on a computer that can't keep up.
      const many = Math.round(
        (count * Math.min(1, (width * height) / room) * look.density ** 2 * (coarse ? 0.6 : 1)) /
          (1 + eased * 0.25),
      );
      const lens = 0.5 / Math.tan((look.viewAngle * Math.PI) / 360);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      use(program, {
        ...shared,
        uCloud: [look.depth, (look.tilt * Math.PI) / 180, look.turn, look.sway],
        uHow: [look.change, (look.size * 1.5) / height, (look.roll * Math.PI) / 180, lens],
        uEdge: [look.fringe, look.edgeBlur],
        uScramble: look.pointerScramble,
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
      gl.disable(gl.BLEND);
      if (look.trails === 0) return;

      const [w, h] = [Math.ceil(sheet.width / 3), Math.ceil(sheet.height / 3)];
      if (tails[0]?.width !== w || tails[0].height !== h) {
        for (const old of tails) old.release();
        tails = [makeSheet(gl, w, h), makeSheet(gl, w, h)];
      }
      const [before, next] = tails as [Sheet, Sheet];
      bindSheets(gl, before.texture, sheet.texture);
      // A frame that follows on from nothing has no tail, so a still one is the same however often drawn.
      const keep = fresh ? 0 : Math.exp(-seconds / (0.1 + 2.4 * look.trails ** 2));
      trail.set({ uBefore: 0, uNow: 1, uSize: [w, h], uKeep: [keep, 1] });
      cover(next);
      tails.reverse();
      // It lies over the glyphs as light, or behind them as ink.
      bindSheets(gl, next.texture, next.texture);
      gl.enable(gl.BLEND);
      gl.blendFunc(palette.dark ? gl.ONE : gl.ONE_MINUS_DST_ALPHA, gl.ONE);
      trail.set({ uSize: [sheet.width, sheet.height], uKeep: [0, 0.35 + 0.5 * look.trails] });
      cover(sheet);
      gl.disable(gl.BLEND);
    },
    release() {
      for (const old of tails) old.release();
      program.release();
      trail.release();
    },
  };
};

/** Draws the neon style, or nothing without WebGL2. */
export const createNeon = (canvas: HTMLCanvasElement) => glyphPainter(canvas, 5, style);
