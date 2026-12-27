// Thin rings of light across the whole box. The rings themselves come from `ring-light`.
import { shaderProgram } from "../../lib/background/background";
import { type LightFrame, lightFragment, lightPainter } from "../../lib/light-pass/light-pass";
import { ringLight, ringUniforms } from "../../lib/ring-light/ring-light";
import { tokenColor } from "../../system/color";
import type { LampRingsLook } from "./styles";

const rings = `${lightFragment}${ringLight}uniform float uFit;
void main() {
  vec2 middle = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 flip = vec2(2, -2) / uFit;
  float hot;
  vec3 c = rings((at() - middle) * flip, (uPointer.xy - middle) * flip, min(uPointer.z, 1.5), 2.0 / (uResolution.y * uFit), hot);
  float most = max(c.r, max(c.g, c.b));
  if (uDark > 0.5) o = vec4(c + hot, 1);
  else {
    // Ink on a light ground, deepest where the light would be white.
    float a = 1.0 - exp(-2.6 * most - 2.0 * hot);
    vec3 hue = c / max(most, 1e-4);
    o = vec4(mix(hue, hue * 0.35, clamp(hot * 0.9, 0.0, 1.0)) * a, a);
  }
}`;

const paintRings = (gl: WebGL2RenderingContext) => {
  const program = shaderProgram(gl, rings);
  if (!program) return undefined;
  return {
    colors: ({ color1, color2, color3 }: LampRingsLook) => [color1, color2, color3].map(tokenColor),
    paint({ now, scene, use, cover, sheet }: LightFrame<LampRingsLook>) {
      const { settings: look, width, height, still } = scene;
      const ages = now.waves.map(({ age }) => age);
      // Each ring takes a moment to come in, a little after the one inside it.
      const open = still || !look.entrance ? 99 : now.age * 4.5;
      use(program, {
        ...ringUniforms(look, now.time, ages, 0, { open, whole: true }),
        // In a tall box they are as large as its width allows.
        uFit: Math.min(1, (0.75 * width) / height),
      });
      cover(sheet);
    },
    release: program.release,
  };
};

/** Draws the rings, or nothing without WebGL2. */
export const createLampRings = (canvas: HTMLCanvasElement) =>
  lightPainter<LampRingsLook>(canvas, paintRings, { rest: 21.9, wave: 2.6 });
