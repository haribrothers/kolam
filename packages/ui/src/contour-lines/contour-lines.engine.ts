// What both views of the land share: how high it is anywhere, the sheet of points laid over it, and
// the line drawn at each height. The graphics card works out every height, so the land can drift
// and change shape while only a few numbers are sent to it.
import { shaderProgram, tokenSeconds } from "../../lib/background/background";
import { lightFragment, lightKit, lightPainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { ContourLinesLook } from "./styles";

/** Points across and down the sheet at each quality, and once for each step a slow card takes. */
const meshes = { low: [150, 130], medium: [240, 210], high: [340, 300] } as const;

/**
 * `land(p)` is the height at a place, about 0 to 1: long hills, smaller ones on them, and fine
 * folds by `detail`. Each layer slides its own way, which is what changes the land's shape.
 * `touch(d, r)` is 1 at a place that is touched and eases to 0 at about `r` from it.
 */
const ground = `${lightKit}
uniform vec2 uCells, uDrift;
uniform vec4 uLand, uTouch;
uniform float uDraw;
out vec4 vLand;
out vec3 vPlace;
float soft(vec2 p, int layer) {
  vec2 c = floor(p);
  vec2 f = p - c;
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec3 i = ivec3(c, layer + int(uSeed) * 7);
  return mix(mix(rnd(i), rnd(i + ivec3(1, 0, 0)), f.x), mix(rnd(i + ivec3(0, 1, 0)), rnd(i + ivec3(1, 1, 0)), f.x), f.y);
}
float land(vec2 p) {
  p = p / uLand.x + uDrift;
  float t = uTime * uLand.y * 0.09;
  p += 0.35 * vec2(soft(p * 0.7 + t * 0.5, 5), soft(p * 0.7 - t * 0.4, 6));
  float h = soft(p * 0.8 + vec2(t, -t * 0.6), 1) * 0.62 + soft(p * 1.7 - vec2(t * 0.8, t), 2) * 0.28;
  h += (soft(p * 3.9 + vec2(-t, t * 1.3), 3) - 0.4) * 0.13 * uLand.z + (soft(p * 8.3 - t, 4) - 0.4) * 0.05 * uLand.z * max(uLand.z - 0.8, 0.0);
  h = smoothstep(0.14, 0.88, h);
  return h * (0.38 + 0.8 * h);
}
float touch(vec2 d, float r) { return exp(-dot(d, d) / (r * r)); }
`;

/**
 * `vLand` is the height, the light the pointer or a click adds, how far off it is from 0 to 1, and
 * the height the pointer is at; `vPlace` is the place on the land and how much the pointer is there.
 * `stroke(w)` is how much of a line `w` px wide covers the pixel: where lines crowd closer than the
 * pixels can show, it eases to their average, so far hills shimmer with none of them.
 */
const lines = `${lightFragment}
uniform vec4 uLines, uTouch;
uniform float uDraw;
in vec4 vLand;
in vec3 vPlace;
float level, strong;
float stroke(float w) {
  float l = vLand.x * uLines.x;
  float per = max(fwidth(l), 1e-4);
  level = floor(l + 0.5);
  strong = uLines.z * (1.0 - step(0.5, mod(level, 5.0)));
  w = max(w * uLines.y * mix(1.0, 1.8, strong) * uPx, 1.0);
  float line = clamp(0.5 * w + 0.5 - abs(l - level) / per, 0.0, 1.0);
  return level < 0.5 ? 0.0 : mix(line, min(w * per, 1.0) * 0.5, smoothstep(0.25, 0.7, per));
}
// The lines at the pointer's own height, right round their hill.
float traced() { return uTouch.x == 1.0 ? exp(-pow((vLand.x - vLand.w) * 14.0, 2.0)) * vPlace.z : 0.0; }
`;

/** Draws a view of the land. `place` is its vertex shader's main and `paint` its fragment's. */
export const contourPainter = (
  canvas: HTMLCanvasElement,
  place: string,
  paint: string,
  uniforms: (look: ContourLinesLook, aspect: number) => Record<string, number | number[]>,
) =>
  lightPainter<ContourLinesLook>(
    canvas,
    (gl) => {
      const program = shaderProgram(gl, lines + paint, ground + place);
      if (!program) return undefined;
      const buffer = gl.createBuffer();
      let mesh = [0, 0];
      const lay = (cols: number, rows: number) => {
        if (mesh[0] === cols && mesh[1] === rows) return;
        mesh = [cols, rows];
        const corners = new Uint32Array(cols * rows * 6);
        let at = 0;
        for (let row = 0; row < rows; row++)
          for (let col = 0; col < cols; col++) {
            const a = row * (cols + 1) + col;
            const b = a + cols + 1;
            for (const corner of [a, a + 1, b, b, a + 1, b + 1]) corners[at++] = corner;
          }
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
      };
      return {
        colors: ({ color, color2 }) => [color, color2].map(tokenColor),
        paint({ now, scene, eased, use, sheet }) {
          const { settings: look, still } = scene;
          const [cols, rows] = meshes[look.quality];
          const share = 1 / (1 + eased * 0.4);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
          lay(Math.round(cols * share), Math.round(rows * share));
          const drawn = now.age / tokenSeconds(canvas, "--duration-trace", 1.2);
          const way = { toward: [0, 1], away: [0, -1], left: [1, 0], right: [-1, 0] }[look.heading];
          use(program, {
            uCells: mesh,
            uDrift: way.map((one) => one * now.time * 0.16),
            uLand: [look.scale, look.change, look.detail * 2, 0],
            uLines: [look.lines, look.lineWidth, look.strongLines ? 1 : 0, 0],
            uTouch: [
              ["raise", "trace", "light"].indexOf(look.pointerEffect),
              look.trail,
              look.clickStyle === "hill" ? 1 : 0,
              0,
            ],
            uDraw: still || !look.entrance ? 1 : Math.min(1, drawn / 1.6),
            ...uniforms(look, sheet.width / sheet.height),
          });
          gl.enable(gl.DEPTH_TEST);
          gl.drawElements(gl.TRIANGLES, (mesh[0] ?? 0) * (mesh[1] ?? 0) * 6, gl.UNSIGNED_INT, 0);
        },
        release() {
          gl.deleteBuffer(buffer);
          program.release();
        },
      };
    },
    { depth: true, trail: 1.6, wave: 3.2 },
  );
