// An old curved screen: large shapes drift across a dense grid and light every block they pass, so
// whole areas are bright while others are dark, and each block dims slowly once they have gone.
import { glyphPainter, gridStyle } from "./glyph-field.engine";

const cell = `
vec4 cell(ivec2 c, vec2 p, float heat) {
  vec2 q = p / uScale * 1.9 + vec2(uTime * 0.07, uTime * 0.02);
  vec2 bend = vec2(cloud(q * 0.8 + uTime * 0.03, 1), cloud(q * 0.8 - uTime * 0.035, 3)) - 0.5;
  float n = cloud(q + bend * 2.2, 5);
  float lit = smoothstep(0.36, 0.54, n);
  // Within a shape the light lies in folds, brightest along one side.
  float fold = cloud(q * 2.4 + bend * 4.0 - uTime * 0.05, 7);
  float own = rnd(ivec3(c, 1));
  float beat = 1.0 + uTwinkle * 0.6 * sin(uTime * (0.8 + 2.2 * own) + own * 40.0);
  float light = lit * (0.26 + 0.8 * smoothstep(0.3, 0.8, fold)) * beat;
  light = max(light, 0.07 + 0.09 * own) + heat * 0.6;
  return vec4(light, smoothstep(0.42, 1.15, light), 0.08 + 0.8 * light + 0.25 * (rnd(ivec3(c, int(uTime * 1.5 + own * 20.0))) - 0.5), 0);
}`;

// uOne: round screen, screen lines, fringe, vignette.
const print = `
void main() {
  vec2 p = at();
  vec2 middle = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 d = (p - middle) / middle;
  float far = dot(d, d);
  p = middle + (p - middle) * (1.0 + uOne.x * (0.16 * far - 0.06));
  vec2 edge = abs((p - middle) / middle);
  vec2 past = max(edge - 0.93, 0.0);
  float glass = uOne.x > 0.0 ? smoothstep(0.085, 0.06, length(past)) : 1.0;
  p = torn(p);
  Cell c = find(p);
  vec2 split = vec2(uOne.z * (0.07 + 0.2 * far), 0.0);
  vec3 ink = vec3(inkOf(c, vec2(0)));
  if (uOne.z > 0.0) ink = vec3(inkOf(c, split), ink.g, inkOf(c, -split));
  float light = c.s.r * room(p) * glass;
  light *= 1.0 - uOne.y * (0.5 + 0.5 * cos(p.y * uResolution.y / uPx * TAU / 3.0));
  light *= 1.0 - uOne.w * smoothstep(0.35, 1.9, far);
  float soft = pool(p).r * room(p) * glass;
  vec3 hue = ramp(c.s.g);
  if (uDark > 0.5) {
    vec3 lit = (hue * (0.12 + light) * 1.25 + vec3(1.0, 0.97, 0.9) * pow(light, 4.0) * 0.45) * ink + hue * soft * soft * 0.16;
    o = vec4(lit, light);
  } else {
    float a = clamp(light * 1.35 + 0.06, 0.0, 1.0) * ink.g + 0.14 * soft * soft;
    vec3 tint = mix(hue, hue * 0.78, smoothstep(0.5, 1.0, light)) * (1.0 - 0.8 * (ink.g - ink));
    o = vec4(tint * a, a);
  }
}`;

/** Draws the terminal style, or nothing without WebGL2. */
export const createTerminal = (canvas: HTMLCanvasElement) =>
  glyphPainter(
    canvas,
    3,
    gridStyle(cell, print, (look) => ({
      one: [look.roundScreen, look.screenLines, look.fringe, look.vignette],
      linger: look.afterglow * 1.6,
    })),
  );
