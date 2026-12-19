// An old curved screen: large shapes churn across a grid of blocks like clouds. Each block they
// light grows from a dot through a plus to a full square, dims slowly once they have gone, and is
// dark where there are none.
import { glyphPainter, gridStyle } from "./glyph-field.engine";

// uTwo: swirl, how much the pointer lights.
const cell = `float cloud(vec2 p, int n) { return 0.65 * soft(p, n) + 0.35 * soft(p * 2.1 + 9.0, n + 1); }
vec4 cell(ivec2 c, vec2 p, float heat) {
  // Turned off the grid, so no shape lies along its rows.
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p / uScale * 1.8 + vec2(uTime * 0.08, uTime * 0.03);
  vec2 bend = vec2(cloud(q * 0.8 + uTime * 0.05, 1), cloud(q * 0.8 - uTime * 0.06, 3)) - 0.5;
  q += bend * 6.0 * uTwo.x;
  // Within a shape the light lies in folds.
  float light = smoothstep(0.36, 0.56, cloud(q, 5)) * (0.2 + 0.85 * smoothstep(0.2, 0.75, soft(q * 2.3 + bend * 5.0, 7)));
  float own = rnd(ivec3(c, 1));
  light *= 1.0 + uTwinkle * 0.5 * sin(uTime * (0.8 + 2.2 * own) + own * 40.0);
  return vec4(light + heat * uTwo.y, 0, -1, 0);
}`;

// uOne: round screen, screen lines, fringe, vignette.
const print = `
void main() {
  vec2 p = at();
  vec2 middle = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 d = (p - middle) / middle;
  float far = dot(d, d);
  p = middle + (p - middle) * (1.0 + uOne.x * (0.16 * far - 0.06));
  vec2 past = max(abs((p - middle) / middle) - 0.93, 0.0);
  float glass = uOne.x > 0.0 ? smoothstep(0.085, 0.06, length(past)) : 1.0;
  Cell c = find(torn(p));
  vec2 split = vec2(uOne.z * (0.03 + 0.06 * far), 0.0);
  vec3 ink = vec3(inkOf(c, vec2(0)));
  if (uOne.z > 0.0) ink = vec3(inkOf(c, split), ink.g, inkOf(c, -split));
  float open = room(p) * glass * (1.0 - uOne.w * smoothstep(0.35, 1.9, far));
  float light = smoothstep(0.02, 0.3, c.s.r) * (0.45 + 0.5 * c.s.r) * open;
  light *= 1.0 - uOne.y * (0.5 + 0.5 * cos(p.y * uResolution.y / uPx * TAU / 4.0));
  float soft = pool(p).r * open;
  vec3 hue = ramp(c.s.r);
  if (uDark > 0.5) o = vec4((hue + pow(c.s.r, 4.0) * 0.3) * light * ink + hue * soft * soft * 0.1, light);
  else {
    float a = clamp(light * 1.2, 0.0, 1.0) * ink.g + 0.12 * soft * soft;
    o = vec4(hue * (1.0 - 0.8 * (ink.g - ink)) * a, a);
  }
}`;

/** Draws the terminal style, or nothing without WebGL2. */
export const createTerminal = (canvas: HTMLCanvasElement) =>
  glyphPainter(
    canvas,
    3,
    gridStyle(cell, print, (look) => ({
      one: [look.roundScreen, look.screenLines, look.fringe, look.vignette],
      two: [look.swirl, look.pointerHeat, 0, 0],
      linger: look.afterglow * 1.6,
    })),
  );
