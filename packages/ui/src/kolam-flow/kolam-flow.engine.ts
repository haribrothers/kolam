// What the five styles share. Each thread is a thin strip of triangles that the graphics card bends
// into place, so the empty ground costs nothing and a thread is crisp at any size.
import { shaderProgram, tokenSeconds } from "../../lib/background/background";
import { type LightFrame, lightKit, lightPainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { KolamFlowLook } from "./styles";

/**
 * The start of a style's vertex shader. Places are in box heights from the middle of the box, along
 * the way the threads run. `along()` goes from 0 to 1 down a strip and `side()` is which of its
 * edges a corner is on. `lay(p, next, wide)` puts the corner beside `p`, `wide` from it, on a strip
 * that goes on to `next`. `toFlow()` turns a place in the box, such as the pointer's, the same way.
 * `uDraw` runs from 0 to 1 as it first shows.
 */
const placeKit = `${lightKit}
uniform float uSteps, uDraw, uWide, uScale;
uniform vec2 uTurn;
out vec4 vInk;
out vec4 vLine;
mat2 turn() { return mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x); }
float aspect() { return uResolution.x / uResolution.y; }
float along() { return float(gl_VertexID / 2) / uSteps; }
float side() { return float(gl_VertexID % 2) * 2.0 - 1.0; }
// A line can't be narrower than a pixel of the sheet, so where it should be it gets less light.
float thin() { return min(uWide * uPx, 1.0); }
float px() { return uPx / uResolution.y; }
float halfway() { return 0.5 * (aspect() * abs(uTurn.x) + abs(uTurn.y)) / uScale; }
vec2 toFlow(vec2 p) { return transpose(turn()) * (p - 0.5 * vec2(aspect(), 1.0)) / uScale; }
// How far a click's pulse has run. It is slower in a narrow box, where it would soon be gone.
float ran(float age) { return age * 0.9 * min(1.0, halfway() * 1.6); }
float bell(float x) { return exp(-x * x); }
float own(int n) { return rnd(ivec3(gl_InstanceID, n, int(uSeed))); }
void put(vec2 p) {
  vec2 s = turn() * p * uScale;
  gl_Position = vec4(s.x / aspect() * 2.0, -s.y * 2.0, 0.0, 1.0);
}
void lay(vec2 p, vec2 next, float wide) {
  vec2 d = next - p;
  d = d / max(length(d), 1e-6);
  put(p + vec2(-d.y, d.x) * side() * wide / uScale);
}
`;

/**
 * The start of its fragment shader. `vInk` is the colour and the strength, and `vLine` is free for
 * the style. `light(hue, core, a)` writes light on a dark ground, or ink on a light one.
 */
const paintKit = `#version 300 es
precision highp float;
precision highp int;
uniform float uDark, uPx, uTime;
uniform vec2 uResolution;
in vec4 vInk;
in vec4 vLine;
out vec4 o;
void light(vec3 hue, float core, float a) {
  if (uDark > 0.5) o = vec4(mix(hue, vec3(1), core) * a, 0);
  else o = vec4(hue * (1.0 - 0.55 * core), 1) * min(a, 1.0);
}
`;

export interface FlowStyle {
  /** The vertex shader's main and the fragment's, after the kits. */
  place: string;
  paint: string;
  /** How many strips there are, and the steps along each. */
  strips(frame: LightFrame<KolamFlowLook>): readonly [strips: number, steps: number];
  uniforms(frame: LightFrame<KolamFlowLook>): Record<string, number | readonly number[]>;
  /** How many seconds it takes to unfold. */
  unfold?: number;
  solid?: boolean;
  rest?: number;
}

/** Draws a style, or nothing without WebGL2. */
export const flowPainter = (canvas: HTMLCanvasElement, colors: number, style: FlowStyle) =>
  lightPainter<KolamFlowLook>(
    canvas,
    (gl) => {
      const program = shaderProgram(gl, paintKit + style.paint, placeKit + style.place);
      if (!program) return undefined;
      return {
        colors: (look) =>
          [
            ...[look.color, look.color2, look.color3, look.color4, look.color5]
              .slice(0, colors)
              .filter((color) => color !== "transparent"),
            look.style === "pinched" ? look.coreColor : look.foldColor,
          ].map(tokenColor),
        paint(frame) {
          const { now, scene, use } = frame;
          const { settings: look, palette, still } = scene;
          const turn = (look.angle * Math.PI) / 180;
          const [strips, steps] = style.strips(frame);
          const took = tokenSeconds(canvas, "--duration-trace", 1.2) * (style.unfold ?? 1.5);
          use(program, {
            uCount: Math.max(1, palette.colors.length - 1),
            uSteps: steps,
            uDraw: still || !look.entrance ? 1 : 1 - (1 - Math.min(1, now.age / took)) ** 2,
            uTurn: [Math.cos(turn), Math.sin(turn)],
            uWide: look.lineWidth,
            uScale: look.scale,
            ...style.uniforms(frame),
          });
          if (style.solid) gl.enable(gl.DEPTH_TEST);
          else {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
          }
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (steps + 1) * 2, strips);
        },
        release: () => program.release(),
      };
    },
    { depth: style.solid ?? false, wave: 3, rest: style.rest ?? 20 },
  );
