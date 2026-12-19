// A picture of a few dozen blocks across, in a few tones, on an old curved screen. A click changes
// the channel: the picture rolls once through static and comes back as another.
import { lightFragment } from "../../lib/light-pass/light-pass";
import { type EmberStyle, emberPainter } from "./ember-field.engine";

/** Seconds a channel takes to change. It never starts again sooner, so it is at most one a second. */
const change = 1.1;

// uForm: wave height, wave count, tones, and the channel. uSwap: how far the change is, 0 to 1, and
// how much static there is. Static is the picture's own blocks, each taken from somewhere else, so
// the screen is no brighter or darker than it was.
const paint = `${lightFragment}
uniform vec4 uForm;
uniform vec2 uSwap;
uniform float uDraw, uScale;
float picture(vec2 p) {
  float n = uForm.w + uSeed;
  float t = uTime * 0.2;
  float a = -0.6 + 0.9 * sin(uForm.w * 2.1);
  p = (p - 0.5 * vec2(uResolution.x / uResolution.y, 1.0)) / uScale;
  p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p * uForm.y * 1.3;
  p += uForm.x * 0.34 * vec2(sin(p.y * 2.6 + t * 1.3 + n), sin(p.x * 2.1 - t + n * 1.7));
  float v = sin(p.x * 4.2 + 1.5 * sin(p.y * 1.5 + t * 0.8 + n * 0.7)) + 1.15 * sin(p.y * 3.4 - t * 0.9 + n) * cos(p.x * 1.7 + t * 0.5);
  return smoothstep(-1.3, 1.5, v + 0.35);
}
void main() {
  ivec2 block = ivec2(gl_FragCoord.xy);
  vec2 p = at();
  // It rolls up once, by a whole screen, so it comes back to where it was.
  p.y = fract(p.y + smoothstep(0.0, 1.0, uSwap.x));
  // Each block of static stays for a third of a second.
  float own = rnd(ivec3(block, 7));
  int beat = int(uTime * 3.0 + own);
  if (rnd(ivec3(block, beat + 99)) < uSwap.y) p = vec2(rnd(ivec3(block, beat)) * uResolution.x / uResolution.y, rnd(ivec3(block, beat + 31)));
  float v = picture(p);
  float tone = min(floor(v * uForm.z), uForm.z - 1.0) / max(uForm.z - 1.0, 1.0);
  tone *= step(abs(p.y - 0.5), 0.5 * uDraw + 0.01);
  vec3 hue = uCount < 1.5 ? uColors[0] : mix(uColors[1], uColors[0], smoothstep(0.35, 0.9, tone));
  if (uDark > 0.5) o = vec4(hue * pow(tone, 1.3) * 0.62, 0);
  else o = vec4(hue, 1) * tone;
}`;

const screen = (): EmberStyle => {
  let [channel, since, last, noise] = [0, change, Number.POSITIVE_INFINITY, 0];
  return {
    paint,
    blocks: true,
    size: ({ scene: { settings: look, width, height } }) => [
      look.columns,
      (look.columns * height) / width,
    ],
    // Blocks of static that went on glowing would add up, and light the whole screen.
    after: () => Math.max(0, 1 - 5 * noise),
    uniforms: ({ now, scene: { settings: look, still }, seconds }) => {
      since += seconds;
      const age = now.waves.at(-1)?.age ?? Number.POSITIVE_INFINITY;
      if (age < last && since >= change) [channel, since] = [channel + 1, 0];
      last = age;
      const far = still ? 1 : Math.min(1, since / change);
      noise = far < 1 ? Math.sin(Math.PI * far) ** 2 : 0;
      return {
        uScale: look.scale,
        uForm: [look.waveHeight, look.waveCount, look.tones, channel - (far < 0.5 ? 1 : 0)],
        uSwap: [far, noise],
      };
    },
  };
};

/** Draws the screen style, or nothing without WebGL2. */
export const createScreen = (canvas: HTMLCanvasElement) => emberPainter(canvas, 2, screen());
