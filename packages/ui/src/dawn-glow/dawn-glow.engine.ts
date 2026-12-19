// What the curtain and the wave share: their colours in a ring, the way a click runs to both sides,
// and how light on a dark ground becomes ink on a light one.
import { type CreatePainter, shaderProgram, smooth } from "../../lib/background/background";
import { lightFragment, lightPainter } from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { DawnGlowLook } from "./styles";

/**
 * `hues(t)` runs through the colours one after another and back to the first, each melting into the
 * next without turning grey. `sent(x, w)` is how much of a click's movement is passing `x`, `w` wide.
 */
const dawnFragment = `${lightFragment}uniform float uClock, uOpen, uScale, uSpill;
float wide() { return uResolution.x / uResolution.y; }
// Where along its waves it starts: nowhere else with the seed it has by itself.
float shift() { return (float(int(uSeed) % 97) - 11.0) * 0.37; }
vec3 hues(float t) {
  t = mod(t, uCount);
  float i = floor(t);
  vec3 a = uColors[int(i)], b = uColors[int(mod(i + 1.0, uCount))];
  return sqrt(mix(a * a, b * b, smoothstep(0.0, 1.0, t - i)));
}
float sent(float x, float w) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float d = (abs(x - uWaves[i].x) - uWaves[i].z * 0.75) / w;
    sum += exp(-d * d) * smoothstep(0.0, 0.2, uWaves[i].z) * exp(-uWaves[i].z * 0.9);
  }
  return sum;
}
void lit(vec3 hue, float light, float hot) {
  // Light that spills adds to what is there, so a wide one leaves room for it.
  if (uDark > 0.5) o = vec4((hue * light + hot) * uSpill, 1);
  else {
    float a = 1.0 - exp(-2.6 * light - 1.6 * hot);
    o = vec4(mix(hue, hue * 0.55, clamp(hot, 0.0, 1.0)) * a, a);
  }
}
`;

/** Draws one shape in so many `seconds` of entrance. */
export const dawnPainter =
  (
    fragment: string,
    uniforms: (look: DawnGlowLook) => Record<string, number | number[]>,
    opens: number,
  ): CreatePainter<DawnGlowLook> =>
  (canvas) =>
    lightPainter<DawnGlowLook>(
      canvas,
      (gl) => {
        const program = shaderProgram(gl, dawnFragment + fragment);
        if (!program) return undefined;
        return {
          colors: (look) =>
            [look.color1, look.color2, look.color3, look.color4, look.color5]
              .filter((color) => color !== "transparent")
              .map(tokenColor),
          paint({ now, scene, use, cover, sheet }) {
            const { settings: look, still } = scene;
            const { progress } = look;
            use(program, {
              // The app's own clock, when it has one: the whole way is half a minute of it.
              uClock:
                progress === undefined ? now.time : 20 + Math.min(1, Math.max(0, progress)) * 30,
              uOpen: still || !look.entrance ? 1 : smooth(now.age / opens),
              uScale: look.scale,
              uSpill: 1 / (1 + (look.shape === "curtain" ? 2.5 : 0.4) * look.glow),
              ...uniforms(look),
            });
            cover(sheet);
          },
          release: program.release,
        };
      },
      { wave: 4 },
    );
