// Even rows of letters over the whole box. Each turns into another in its own time; most rest, and
// here and there a short run of them lights up and fades again.
import { glyphPainter, gridStyle, layKit } from "./glyph-field.engine";

// uOne: rest opacity, change rate, smooth, centre fade.
// A row is cut into pieces of a dozen letters. In each turn of its own a piece has a run or has
// none, and a run passes along its piece, bright at its head, as it comes and goes.
const cell = `
vec4 cell(ivec2 c, vec2 p, float heat) {
  c += int(uSeed) * 5;
  float own = rnd(ivec3(c, 1));
  float turn = uTime * uOne.y * (0.25 + 1.1 * own * own) + own * 50.0;
  int now = int(floor(turn));
  float part = fract(turn);
  // It dims into the next one, or snaps to it.
  float there = uOne.z > 0.5 ? smoothstep(0.0, 0.16, part) * smoothstep(1.0, 0.84, part) : 1.0;
  float x = float(c.x) / (12.0 * uScale) + rnd(ivec3(c.y, 2, 2));
  int piece = int(floor(x));
  float beat = uTime * (0.1 + 0.25 * uFlow) + rnd(ivec3(piece, c.y, 3)) * 9.0;
  float age = fract(beat);
  float from = fract(x) - (age * 1.3 - 0.35) * step(0.001, uFlow) - 0.25;
  float lit = step(rnd(ivec3(piece, c.y, int(beat) + 20)), 0.45) * smoothstep(0.0, 0.25, age) * smoothstep(1.0, 0.65, age);
  lit *= smoothstep(-0.35, 0.2, from) * smoothstep(0.32, 0.24, from);
  lit *= 1.0 + uTwinkle * 0.5 * sin(uTime * (1.0 + 2.0 * own) + own * 40.0);
  lit = clamp(lit + heat * 0.95, 0.0, 1.0);
  vec2 d = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) * vec2(0.62, 1.0);
  float clear = 1.0 - uOne.w * smoothstep(0.5, 0.12, length(d));
  return vec4(there * clear, lit, rnd(ivec3(c, now)), 0);
}`;

const print = `${layKit}
void main() {
  vec2 p = torn(at());
  Cell c = find(p);
  float lit = c.s.g;
  float ink = inkOf(c, vec2(0)) * c.s.r * room(p);
  vec3 hue = mix(uColors[int(uCount)], ramp(lit), smoothstep(0.02, 0.2, lit));
  o = lay(hue, min(ink * mix(uOne.x * 1.2, 1.4, smoothstep(0.0, 0.5, lit)), 1.0), uDark * ink * pow(lit, 3.0) * 0.6);
}`;

/** Draws the letters style, or nothing without WebGL2. */
export const createLetters = (canvas: HTMLCanvasElement) =>
  glyphPainter(
    canvas,
    3,
    gridStyle(cell, print, (look) => ({
      one: [look.restOpacity, look.changeRate, look.smooth ? 1 : 0, look.centerFade],
      wide: 0.82,
    })),
    { rest: true, floor: 0.58 },
  );
