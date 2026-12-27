// The quiet field: light and heavy glyphs in one colour, on slow hills of weight that wander.
// Near the pointer, and where a click's ring passes, they grow heavier.
import { glyphPainter, gridStyle, layKit } from "./glyph-field.engine";

const cell = `
vec4 cell(ivec2 c, vec2 p, float heat) {
  float col = float(c.x) / uScale + (uSeed - 108.0) * 7.3;
  float row = float(c.y) / uScale;
  float land = 0.5 + 0.27 * sin(col * 0.15 + uTime * 0.23 + 2.0 * sin(row * 0.1 - uTime * 0.13))
    + 0.23 * sin(row * 0.21 - uTime * 0.19 + 1.7 * sin(col * 0.07 + uTime * 0.1));
  float own = rnd(ivec3(c, 1));
  // Each glyph changes every few seconds, in its own time.
  float slip = floor(rnd(ivec3(c, int(uTime / 5.0 + own))) * 3.0) - 1.0;
  float light = (0.25 + 0.75 * land) * (1.0 + uTwinkle * 0.5 * sin(uTime * (0.7 + 2.0 * own) + own * 40.0));
  return vec4(light + heat * 0.5, 0, land * land * 1.1 + slip / uGlyphs + heat * 0.45, 0);
}`;

const print = `${layKit}
void main() {
  vec2 p = torn(at());
  Cell c = find(p);
  o = lay(uColors[0], min(inkOf(c, vec2(0)) * (c.s.r + c.s.a) * room(p), 1.0), 0.0);
}`;

/** Draws the calm style, or nothing without WebGL2. */
export const createCalm = (canvas: HTMLCanvasElement) =>
  glyphPainter(
    canvas,
    1,
    gridStyle(cell, print, () => ({})),
  );
