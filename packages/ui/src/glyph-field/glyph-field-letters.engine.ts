// Even rows of letters over the whole box. Each turns into another in its own time; most rest, and
// where the light drifts by they are lit in colour.
import { glyphPainter, gridStyle } from "./glyph-field.engine";

// uOne: rest opacity, change rate, smooth, centre fade.
const cell = `
vec4 cell(ivec2 c, vec2 p, float heat) {
  float own = rnd(ivec3(c, 1));
  float turn = uTime * uOne.y * (0.25 + 1.1 * own * own) + own * 50.0;
  int now = int(floor(turn));
  float part = fract(turn);
  // It dims into the next one, or snaps to it.
  float there = uOne.z > 0.5 ? smoothstep(0.0, 0.16, part) * smoothstep(1.0, 0.84, part) : 1.0;
  vec2 q = p / uScale;
  float stream = cloud(q * 1.5 + vec2(uTime * 0.16, -uTime * 0.07) * uFlow * 2.0, 1);
  float lit = smoothstep(0.43, 0.74, stream + 0.24 * (rnd(ivec3(c, now + 9)) - 0.5));
  lit = max(lit, 0.8 * step(0.97, rnd(ivec3(c, now + 5))));
  lit *= 1.0 + uTwinkle * 0.5 * sin(uTime * (1.0 + 2.0 * own) + own * 40.0);
  lit = clamp(lit + heat * 0.95, 0.0, 1.0);
  vec2 d = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) * vec2(0.62, 1.0);
  float clear = 1.0 - uOne.w * smoothstep(0.5, 0.12, length(d));
  return vec4(there * clear * mix(0.28, 1.0, lit), lit, rnd(ivec3(c, now)), 0);
}`;

const print = `
void main() {
  vec2 p = torn(at());
  Cell c = find(p);
  float lit = c.s.g;
  float ink = inkOf(c, vec2(0)) * c.s.r * room(p);
  vec3 hue = mix(uColors[0], mix(uColors[1], uColors[2], smoothstep(0.35, 0.9, lit)), smoothstep(0.08, 0.35, lit));
  float strong = mix(uOne.x * 4.2, 1.35, smoothstep(0.02, 0.4, lit));
  o = lay(hue, min(ink * strong, 1.0), uDark * ink * pow(lit, 4.0) * 0.5);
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
  );
