// What the styles of the spectrum share: their colours, where the picture lies, the way it opens,
// and how light on a dark ground becomes ink on a light one.
import { type CreatePainter, shaderProgram, smooth } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { SpectrumLook } from "./styles";

/**
 * For both of a style's shaders. `uOpen` runs from 0 to 1 as it opens and `uMove` is how far the
 * picture is moved, in box heights. `bell(x)` is 1 at 0 and eases to 0 at about 2.
 */
const shared = `${noiseKit}uniform float uOpen, uScale;
uniform vec2 uMove;
float wide() { return uResolution.x / uResolution.y; }
float bell(float x) { return exp(-x * x); }
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
`;

/**
 * The start of a fragment shader. `lit(hue, light, hot)` writes light of a colour, the part `hot` of
 * it burnt to white: on a light ground it is ink instead, deepest where it would be hottest.
 */
export const spectrumFragment = `${lightFragment}${shared}
void lit(vec3 hue, float light, float hot) {
  hot = clamp(hot, 0.0, 1.0);
  if (uDark > 0.5) o = vec4(mix(hue, vec3(1), hot) * light, 1);
  else {
    float a = 1.0 - exp(-1.7 * light);
    o = vec4(mix(hue, hue * 0.45, hot) * a, a);
  }
}
`;

/** The start of a vertex shader for many pieces, each drawn as a strip of its own. */
export const spectrumVertex = `${lightKit}${shared}`;

const unfolds = 1.7;

/** The theme's colours turned round the colour wheel and made stronger or greyer, 0 to 1. */
const tuned = ({ scene: { settings, palette } }: LightFrame<SpectrumLook>, count: number) => {
  const turn = (settings.hueShift * Math.PI) / 180;
  const [c, s] = [Math.cos(turn), Math.sin(turn) / Math.sqrt(3)];
  return palette.colors.slice(0, count).flatMap((color) => {
    const [r, g, b] = color.map((channel) => channel / 255) as [number, number, number];
    const grey = (r + g + b) / 3;
    return [
      [r, b - g],
      [g, r - b],
      [b, g - r],
    ].map(([one = 0, across = 0]) =>
      Math.min(1, Math.max(0, grey + ((one - grey) * c + across * s) * settings.saturation)),
    );
  });
};

export interface SpectrumStyle {
  fragment: string;
  /** Its own uniforms, by the settings and the moment. */
  uniforms(frame: LightFrame<SpectrumLook>): Record<string, number | readonly number[]>;
  /** Places pieces of its own rather than covering the box, and draws them. */
  vertex?: string;
  strips?(frame: LightFrame<SpectrumLook>, set: (more: Record<string, number>) => void): void;
  /** Colours it adds after the five. */
  extra?(look: SpectrumLook): string[];
  wave?: number;
  holds?(look: SpectrumLook): boolean;
}

/** Draws one style, or nothing without WebGL2. */
export const spectrumPainter =
  ({
    fragment,
    vertex,
    uniforms,
    strips,
    extra = () => [],
    wave = 3,
    holds = () => false,
  }: SpectrumStyle): CreatePainter<SpectrumLook> =>
  (canvas) =>
    lightPainter<SpectrumLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(
          gl,
          spectrumFragment + fragment,
          vertex && spectrumVertex + vertex,
        );
        if (!program) return undefined;
        return {
          colors: (look) =>
            [look.color, look.color2, look.color3, look.color4, look.color5]
              .filter((color) => color !== "transparent")
              .concat(extra(look))
              .map(tokenColor),
          paint(frame) {
            const { now, scene, use, cover, sheet } = frame;
            const { settings: look, palette, still, width, height } = scene;
            const count = palette.colors.length - extra(look).length;
            const values = {
              uCount: count,
              uColors: tuned(frame, count),
              uOpen: still || !look.entrance ? 1 : smooth(now.age / unfolds),
              uMove: [(look.offsetX * width) / height, look.offsetY],
              uScale: look.scale,
              ...uniforms(frame),
            };
            use(program, values);
            if (!strips) return cover(sheet);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            strips(frame, (more) => use(program, { ...values, ...more }));
          },
          release: program.release,
        };
      },
      { wave, holds },
    );
