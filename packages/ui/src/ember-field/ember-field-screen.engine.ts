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
float own(int i, int n) { return rnd(ivec3(i, n, int(uForm.w) * 31 + int(uSeed))); }
// Eight long, rounded shapes, all slanted much the same way, that bulge, run into one another and
// part. From 0 for the dark to 1 for the middle of a shape.
float picture(vec2 p) {
  vec2 all = vec2(uResolution.x / uResolution.y, 1.0);
  float t = uTime * 0.2;
  float lean = -0.55 + 1.1 * step(0.5, fract(uForm.w * 0.5 + 0.25));
  // The room each has, so that they cover as much of a tall box as of a wide one.
  float unit = sqrt(all.x / (8.0 * uForm.y));
  p = 0.5 * all + (p - 0.5 * all) / uScale;
  // Drawn smaller, the picture reaches further, and needs more shapes.
  float space = 1.0 / min(uScale, 1.0);
  p += uForm.x * unit * 0.16 * vec2(sin(p.y * 5.0 + t * 1.3 + uForm.w), sin(p.x * 4.0 - t + uForm.w * 1.7));
  float near = 9.0;
  float hole = 0.0;
  for (int i = 0; i < 40; i++) {
    if (float(i) >= 8.0 * uForm.y * space * space) break;
    vec2 seat = fract(vec2(float(i) * 0.7548777, float(i) * 0.5698403) + vec2(own(0, 1), own(0, 2)));
    vec2 d = p - 0.5 * all - (seat - 0.5) * all * space;
    d -= unit * 0.13 * vec2(sin(t * (0.7 + 0.5 * own(i, 3)) + float(i) * 2.0), cos(t * (0.6 + 0.5 * own(i, 4)) + float(i) * 3.0));
    float a = lean + 0.5 * (own(i, 5) - 0.5);
    d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
    float long_ = unit * (0.2 + 0.24 * own(i, 6));
    float fat = unit * (0.165 + 0.085 * own(i, 7)) * (1.0 + 0.18 * uForm.x * sin(t * 2.0 + float(i) * 1.9));
    float far = (length(vec2(max(abs(d.x) - long_, 0.0), d.y)) - fat) / unit;
    // Some have a dim hole in the middle.
    if (own(i, 8) < 0.4) hole = max(hole, smoothstep(0.05, -0.03, (length(vec2(max(abs(d.x) - long_ * 0.6, 0.0), d.y)) - fat * 0.36) / unit));
    float h = clamp(0.5 + 0.5 * (near - far) / 0.1, 0.0, 1.0);
    near = mix(near, far, h) - 0.1 * h * (1.0 - h);
  }
  return mix(clamp(0.67 - near * 3.0, 0.0, 1.0), 0.45, hole);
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
  if (uDark > 0.5) o = vec4(hue * pow(tone, 1.5) * 0.8, 0);
  else o = vec4(hue, 1) * pow(tone, 1.3);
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
