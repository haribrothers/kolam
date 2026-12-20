// What both modes of the lines share. Each line is a strip laid along a curve, so it stays crisp
// however it bends, and where lines crowd together their light adds up by itself.
import { type CreatePainter, shaderProgram, smooth } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { springClock, springOf, springSpeed } from "../../lib/spring-net/spring-net";
import { tokenColor } from "../../system/color";
import type { RippleLinesLook } from "./styles";

/**
 * The start of a vertex shader that lays lines: `gl_InstanceID` is the line and `along()` how far
 * along it the point is, 0 to 1. It finds the place in box heights from the middle of the box, and
 * which way the line runs there, and `put`s it with its half width in pixels, how soft its edge
 * is, its colour and its light. uLay: angle, half the length, half the breadth, lines. uWave:
 * height, 1/size, twist, pieces. uShine: highlight, its width, the scan (-9 for none), how open.
 * uHold: the pointer's hold with its wobble, return time, bounce, time of the colours.
 */
const layKit = `${lightKit}
uniform vec4 uLay, uWave, uShine, uHold;
out vec4 vInk;
out vec3 vRim;
out float vSoft;
float along() { return float(gl_VertexID >> 1) / uWave.w; }
float seed(int n) { return rnd(ivec3(n, 3, int(uSeed))) * TAU; }
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
vec2 mid() { return vec2(0.5 * uResolution.x / uResolution.y, 0.5); }
float reach(vec2 d, float r) { return exp(-dot(d, d) / (r * r)); }
void put(vec2 p, vec2 way, float u, float half_, float soft_, vec3 hue, float light) {
  float side = float(gl_VertexID & 1) * 2.0 - 1.0;
  // A line thinner than a pixel is drawn a pixel wide and fainter.
  light *= min(1.0, half_ * 2.0);
  half_ = max(half_, 0.5);
  float out_ = half_ + soft_ + 0.5;
  way = normalize(way + 1e-6);
  p = (p + mid()) * uResolution.y + vec2(-way.y, way.x) * side * out_;
  gl_Position = vec4(p.x / uResolution.x * 2.0 - 1.0, 1.0 - p.y / uResolution.y * 2.0, 0, 1);
  vInk = vec4(hue, light);
  vRim = vec3(side * out_, half_, u * uResolution.y);
  vSoft = soft_;
}
`;

// Light on a dark ground goes past the line's own colour to white where it is strongest; on a light
// ground it is ink that deepens instead. uDash: 0 solid, 1 dashed, 2 dots, and px to a css px.
const lineFragment = `${lightFragment}
uniform vec2 uDash;
in vec4 vInk;
in vec3 vRim;
in float vSoft;
void main() {
  float s = max(vSoft, 0.5);
  float a = clamp((vRim.y + s - abs(vRim.x)) / (2.0 * s), 0.0, 1.0);
  a *= a * (3.0 - 2.0 * a);
  if (uDash.x > 0.0) {
    float w = max(vRim.y, 0.8 * uDash.y);
    float every = uDash.x < 1.5 ? 16.0 * uDash.y + 4.0 * w : 4.0 * uDash.y + 3.0 * w;
    float x = abs(fract(vRim.z / every) - 0.5) * every;
    if (uDash.x < 1.5) a *= clamp(every * 0.3 - x + 0.5, 0.0, 1.0);
    else a = clamp(w + s - length(vec2(x, vRim.x)), 0.0, 1.0);
  }
  float light = vInk.a * a;
  float hot = max(vInk.a - 1.0, 0.0);
  if (uDark > 0.5) o = vec4(mix(vInk.rgb, vec3(1), min(hot, 0.92)) * min(vInk.a, 1.0) * a, 1);
  else o = vec4(mix(vInk.rgb, vInk.rgb * 0.22, min(hot, 1.0)), 1) * min(light, 1.0);
}`;

/** How a mode lays its lines for one frame. */
interface Laying {
  /** How many lines there are, and the pieces each is made of. */
  lines: number;
  pieces: number;
  uniforms?: Record<string, number | number[]>;
}

/** Draws one mode: `place` is the rest of its vertex shader, and `lay` sets it out for a frame. */
export const linePainter =
  (
    place: string,
    make: (gl: WebGL2RenderingContext) => {
      lay(frame: LightFrame<RippleLinesLook>, size: { long: number; broad: number }): Laying;
      release?(): void;
    },
  ): CreatePainter<RippleLinesLook> =>
  (canvas) =>
    lightPainter<RippleLinesLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(gl, lineFragment, layKit + place);
        if (!program) return undefined;
        const mode = make(gl);
        const clock = springClock();
        // How firmly the pointer holds the lines: it swings past its mark and back when it lets go.
        let [held, speed, hue] = [0, 0, 0];
        return {
          colors: (look) => [look.color, look.color2, look.color3].map(tokenColor),
          paint(frame) {
            const { scene, now, seconds, use, fresh } = frame;
            const { settings: look, palette, width, height, ratio, still } = scene;
            if (fresh) [held, speed, hue] = [0, 0, 0];
            const spring = springOf(Math.min(look.returnTime, 1.6) * 0.6, look.bounce);
            clock(seconds, () => {
              speed = springSpeed(speed, held - now.near * look.pointerPull, spring);
              held += speed / 120;
            });
            hue += seconds * look.speed * look.colorSpeed;
            const angle = (look.angle * Math.PI) / 180;
            const [c, s] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))];
            const wide = width / height;
            const size = { long: (wide * c + s) / 2, broad: (wide * s + c) / 2 };
            const { lines, pieces, uniforms } = mode.lay(frame, size);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            use(program, {
              uLay: [angle, size.long, size.broad, lines],
              uWave: [look.waveHeight, 1 / (look.waveSize * look.scale), look.twist, pieces],
              uShine: [
                look.highlight,
                look.highlightWidth,
                look.scan ? ((now.time / 5) % 1) * 2.8 - 1.4 : -9,
                still || !look.entrance ? 1 : smooth(now.age / 2),
              ],
              uHold: [held, look.returnTime, look.bounce, hue],
              uDash: [["solid", "dashed", "dots"].indexOf(look.lineStyle), ratio],
              uLine: look.lineWidth * ratio,
              ...uniforms,
            });
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, pieces * 2 + 2, lines);
          },
          release() {
            program.release();
            mode.release?.();
          },
        };
      },
      // A moment at which a scan, if there is one, is in the box.
      { wave: 5, floor: 0.6, rest: 22 },
    );
