// What the styles of the light corridor share. Each is made of thin strips that the graphics card
// lays along a path of its own, so a line stays crisp at any size and the space between lines costs
// nothing. A soft layer under them is drawn only where a style has one.
import { type CreatePainter, shaderProgram, smooth } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { LightCorridorLook } from "./styles";

const shared = `${noiseKit}uniform float uOpen, uScale;
uniform vec4 uHot;
float wide() { return uResolution.x / uResolution.y; }
float bell(float x) { return exp(-x * x); }
`;

/**
 * The start of a style's vertex shader. `lay(p, next, w, soft)` puts the strip's corner beside `p`,
 * on a path that goes on to `next`: `w` is the line's half width and `soft` how far its own light
 * spills, in pixels. `end` is how far past the line's end this corner is, so that a strip of one
 * step is a round dot. The style sets `vInk` (colour and light) and `vHot` (how white it is, how
 * much spills and how much of the line itself is left when it is out of focus).
 */
const vertexKit = `${lightKit}${shared}uniform float uSteps;
out vec4 vInk, vAcross;
out vec3 vHot;
// Every strip is part of one long one, joined where it has no width: a processor draws that far
// faster than as many small ones.
int strip() { return gl_VertexID / (2 * int(uSteps) + 4); }
int corner() { return clamp(gl_VertexID % (2 * int(uSteps) + 4) - 1, 0, 2 * int(uSteps) + 1); }
float own(int n) { return rnd(ivec3(strip(), n, int(uSeed))); }
// A click's light comes in over a third of a second, so that it's never a flash. Only three are
// kept: the oldest goes out before a fourth can take its place, a third of a second at the soonest.
float kept(int k) { return smoothstep(0.0, 0.34, uWaves[k].z) * (k == 0 ? smoothstep(0.34, 0.0, uWaves[2].z) : 1.0); }
float side() { return float(corner() % 2) * 2.0 - 1.0; }
void lay(vec2 p, vec2 next, float w, float soft, float end) {
  float most = max(w, 0.5);
  float room = most + 1.0 + 2.2 * soft;
  vec2 d = next - p;
  d /= max(length(d), 1e-6);
  vAcross = vec4(side() * room, end * room, most, min(2.0 * w, 1.0));
  vHot.z = max(soft, 0.01);
  p += (vec2(-d.y, d.x) * side() + d * end) * room / uResolution.y;
  gl_Position = vec4(p.x / wide() * 2.0 - 1.0, 1.0 - p.y * 2.0, 0, 1);
}
`;

/** Light of a colour on a dark ground, and ink, deepest where it would be hottest, on a light one. */
const inkKit = `${lightFragment}${shared}
void lit(vec3 hue, float light, float hot) {
  hot = clamp(hot, 0.0, 1.0);
  if (uDark > 0.5) o = vec4(mix(hue, uHot.rgb, hot) * light, 1);
  else {
    float a = 1.0 - exp(-1.9 * light);
    o = vec4(mix(hue, mix(hue * 0.5, uHot.rgb, uHot.a), hot) * a, a);
  }
}
`;
const strand = `${inkKit}in vec4 vInk, vAcross;
in vec3 vHot;
void main() {
  if (vInk.a < 0.003) discard;
  float x = length(vAcross.xy);
  float line = clamp(vAcross.z + 0.5 - x, 0.0, 1.0) * vAcross.w;
  float far = max(x - vAcross.z, 0.0) / vHot.z;
  lit(vInk.rgb, vInk.a * max(line, vHot.y * exp(-far * far)), vHot.x * max(line, 0.6 * vHot.y * exp(-3.0 * far * far)));
}`;

type Values = Record<string, number | readonly number[]>;
type Frame = LightFrame<LightCorridorLook>;

export interface CorridorStyle {
  vertex: string;
  /** Its own uniforms, by the settings and the moment. */
  uniforms(frame: Frame): Values;
  /** Draws its strips: each has so many steps along it, and there are so many of them. */
  strips(frame: Frame, draw: (steps: number, many: number, more?: Values) => void): void;
  /** The main code of a soft layer drawn first, over the whole box. */
  under?: string;
  hasUnder?(look: LightCorridorLook): boolean;
  /** Colours it adds after the ones the light runs through. */
  extra?(look: LightCorridorLook): string[];
  holds?(look: LightCorridorLook): boolean;
  /** Seconds it takes to open, and that a click lasts. */
  opens?: number;
  wave?: number;
  rest?: number;
}

/** Draws one style, or nothing without WebGL2. */
export const corridorPainter =
  ({
    vertex,
    uniforms,
    strips,
    under,
    hasUnder = () => true,
    extra = () => [],
    holds = () => false,
    opens = 1.8,
    wave = 2.4,
    rest = 20,
  }: CorridorStyle): CreatePainter<LightCorridorLook> =>
  (canvas) =>
    lightPainter<LightCorridorLook>(
      canvas,
      (gl) => {
        const lines = shaderProgram(gl, strand, vertexKit + vertex);
        const below = under ? shaderProgram(gl, inkKit + under) : undefined;
        if (!lines || (under && !below)) return undefined;
        return {
          colors: (look) =>
            [look.color, look.color2, look.color3, look.color4, look.color5]
              .filter((color) => color !== "transparent")
              .concat(extra(look))
              .map(tokenColor),
          paint(frame) {
            const { now, scene, use, cover, sheet } = frame;
            const { settings: look, palette, still } = scene;
            const values: Values = {
              uCount: palette.colors.length - extra(look).length,
              uOpen: still || !look.entrance ? 1 : smooth(now.age / opens),
              uScale: look.scale,
              uHot: [1, 1, 1, 0],
              ...uniforms(frame),
            };
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            if (below && hasUnder(look)) {
              use(below, values);
              cover(sheet);
            }
            strips(frame, (steps, many, more) => {
              if (many === 0) return;
              use(lines, { ...values, uSteps: steps, ...more });
              gl.drawArrays(gl.TRIANGLE_STRIP, 0, many * (2 * steps + 4));
            });
          },
          release() {
            lines.release();
            below?.release();
          },
        };
      },
      { rest, wave, holds },
    );

/** One of the palette's colours, counted from the last, from 0 to 1. */
export const hue = ({ scene: { palette } }: Frame, fromLast: number): number[] =>
  (palette.colors.at(-fromLast) ?? [0, 0, 0]).map((channel) => channel / 255);

/**
 * A number from 0 to 1 that follows whether a press is held. The clock runs ahead by `faster`
 * seconds a second while it is, and the moment keeps that, so a saved one carries on from there.
 */
export const pressed = () => {
  let held = 0;
  return ({ now, seconds, fresh, scene: { still, settings } }: Frame, faster: number): number => {
    if (fresh || still) held = 0;
    held += ((now.held ? 1 : 0) - held) * (1 - Math.exp(-seconds * (now.held ? 4 : 2.5)));
    if (!still) now.time += seconds * held * faster * settings.speed;
    return held;
  };
};
