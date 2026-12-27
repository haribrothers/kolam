// What the styles of the cloth share: their colours, the hand that drags them, the way they unfold,
// and how light on a dark ground becomes ink on a light one.
import { type CreatePainter, shaderProgram, smooth } from "../../lib/background/background";
import { lightFragment, lightKit, lightPainter, noiseKit } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { FabricFlowLook } from "./styles";

/**
 * For both of a style's shaders. `uDrag` is how far the pointer has just pulled the cloth, in box
 * heights, and `uOpen` runs from 0 to 1 as it unfolds. `reach(d, r)` is 1 at a place that is
 * touched and eases to 0 at about `r` from it; `spin(a)` turns a place by an angle.
 */
const shared = `${noiseKit}uniform vec2 uDrag;
uniform float uOpen, uScale;
float reach(vec2 d, float r) { return exp(-dot(d, d) / (r * r)); }
// One of many things in a row takes its share of the colours, however many there are of each.
vec3 share(float i, float many) {
  float at = i * max(uCount, many) / many;
  return mix(uColors[int(mod(at, uCount))], uColors[int(mod(at + 1.0, uCount))], fract(at));
}
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
float wide() { return uResolution.x / uResolution.y; }
`;

/**
 * The start of a fragment shader. `lit(hue, light, hot)` writes light of a colour with white-hot
 * light over it: on a light ground it is ink instead, deepest where it would be hottest.
 */
export const clothFragment = `${lightFragment}${shared}
void lit(vec3 hue, float light, vec3 hot) {
  float h = max(hot.r, max(hot.g, hot.b));
  if (uDark > 0.5) o = vec4(hue * light + hot, 1);
  else {
    float a = 1.0 - exp(-1.9 * light - 2.5 * h);
    o = vec4(mix(hue, hue * 0.3, clamp(h, 0.0, 1.0)) * a, a);
  }
}
`;

/** The start of a vertex shader for a sheet: `cell()` is the corner it places, 0 to 1 each way. */
export const clothVertex = `${lightKit}${shared}
uniform vec2 uCells;
vec2 cell() { return vec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)) / uCells; }
`;

/** Seconds the cloth takes to unfold. */
const unfolds = 1.8;

/** Draws one style. With `vertex` it is a sheet of `cells` folded in space, not a flat picture. */
export const clothPainter =
  (
    fragment: string,
    uniforms: (look: FabricFlowLook, high: number) => Record<string, number | number[]>,
    {
      count = 3,
      extra = () => [],
      vertex,
      cells = [1, 1],
      wave = 3.5,
      floor = 0,
    }: {
      /** How many of the colours it uses, and others it adds after them. */
      count?: number;
      extra?: (look: FabricFlowLook) => string[];
      vertex?: string;
      cells?: readonly [number, number];
      /** Seconds a click lasts. */
      wave?: number;
      floor?: number;
    } = {},
  ): CreatePainter<FabricFlowLook> =>
  (canvas) =>
    lightPainter<FabricFlowLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(gl, clothFragment + fragment, vertex && clothVertex + vertex);
        if (!program) return undefined;
        // A place that follows the pointer slowly: how far it is behind is how far the cloth is pulled.
        let held = [0, 0];
        return {
          colors: (look) =>
            [look.color, look.color2, look.color3, look.color4, look.color5]
              .slice(0, count)
              .filter((color) => color !== "transparent")
              .concat(extra(look))
              .map(tokenColor),
          paint({ now, seconds, fresh, scene, eased, use, cover, sheet }) {
            const { settings: look, palette, still, height } = scene;
            const follow = fresh || now.near < 0.05 ? 1 : 1 - Math.exp(-seconds * 2.2);
            held = [now.x, now.y].map((to, i) => (held[i] ?? 0) + (to - (held[i] ?? 0)) * follow);
            const size = cells.map((one) => Math.round(one / (1 + eased * 0.3)));
            use(program, {
              uCount: palette.colors.length - extra(look).length,
              uDrag: [now.x - (held[0] ?? 0), now.y - (held[1] ?? 0)].map(
                (far) => far * now.near * look.pointerPull,
              ),
              uOpen: still || !look.entrance ? 1 : smooth(now.age / unfolds),
              uScale: look.scale,
              uCells: size,
              ...uniforms(look, height),
            });
            if (!vertex) return cover(sheet);
            gl.enable(gl.DEPTH_TEST);
            const [across = 1, down = 1] = size;
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, across * 2 + 2, down);
          },
          release: program.release,
        };
      },
      { depth: Boolean(vertex), wave, floor },
    );

export const radians = (degrees: number) => (degrees * Math.PI) / 180;
