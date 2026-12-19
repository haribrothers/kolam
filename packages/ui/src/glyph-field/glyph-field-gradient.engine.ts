// One light over about half the box, white-hot at its heart. It is a smooth wash of colour with
// glyphs printed over it: the brighter the light, the heavier the glyph.
import { glyphPainter, gridStyle } from "./glyph-field.engine";

// uOne: the shape, softness, depth blur, glow opacity. uTwo: glyph opacity.
// `glow(p)` is the light at a place, 0 to 1. Slow swells push its edge in and out. `horizon` is the
// rim of a great ball with the light lying over it; `eclipse` is brightest on one side, where the
// light comes past the edge.
const glow = `
float glow(vec2 p) {
  vec2 middle = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 d = p - middle;
  float t = uTime * 0.35 + uSeed;
  float flow = sin(d.x * 3.1 / uScale + t + 2.0 * sin(d.y * 2.3 - t * 0.7)) * sin(d.y * 3.7 / uScale + t * 0.9) * uFlow;
  vec2 pull = (uPointer.xy - middle) * min(uPointer.z, 1.0);
  float far;
  if (uOne.x < 0.5) {
    float r = length((d - pull * 0.12 - vec2(0, 2.02 - 0.1 * uScale)) * vec2(0.82, 1.0)) - 1.78;
    far = (r > 0.0 ? r / (0.62 * uScale) : -r / 0.5) + 0.14 * abs(d.x) / middle.x;
  } else if (uOne.x < 1.5) {
    float up = 0.56 - d.y;
    float wide = (0.16 + 0.5 * smoothstep(1.1, 0.0, up)) * uScale;
    d.x += (0.16 * sin(up * 6.0 - t * 4.0 + sin(up * 3.0 + t)) * uFlow - pull.x * 0.4) * up;
    far = length(vec2(d.x / wide, up * 0.95 / uScale));
  } else if (uOne.x < 2.5) {
    d.x -= pull.x * 0.25 + 0.1 * uFlow * sin(d.y * 5.0 + t * 1.5);
    far = abs(d.x) / (0.28 + 1.6 * d.y * d.y) / uScale + 0.35 * abs(d.y);
  } else {
    vec2 e = d - pull * 0.16;
    float r = length(e) - 0.3 * uScale;
    float side = 0.5 + 0.5 * dot(normalize(e + 1e-5), sin(t * 0.5 + vec2(1.57, 0)));
    far = r > 0.0 ? r / (0.42 * uScale) + 0.55 * (1.0 - side) : 0.12 - r * 14.0;
  }
  return exp(-pow(max(far + flow * 0.16, 0.0) * mix(1.75, 1.05, uOne.y), mix(2.6, 1.35, uOne.y)));
}`;

const cell = `${glow}
vec4 cell(ivec2 c, vec2 p, float heat) {
  float light = glow(p);
  float own = rnd(ivec3(c, 1));
  light *= 1.0 + uTwinkle * 0.3 * sin(uTime * (0.7 + 2.0 * own) + own * 40.0);
  return vec4(light + heat * 0.5, 0, light + heat * 0.3 + (rnd(ivec3(c, int(uTime * 0.6 + own * 20.0))) - 0.5) * 0.3, 0);
}`;

// The wash never reaches full light, and is a little darker right behind each glyph, so the glyphs
// can be read where it is brightest.
const print = `${glow}
void main() {
  vec2 p = torn(at());
  Cell c = find(p);
  float ink = inkOf(c, vec2(0));
  float blurred = glyphAt(int(c.s.b * 255.5), c.q, uLod + 2.4);
  float open = room(p);
  float wash = min(glow(p) + 0.35 * pool(p).a, 1.0);
  ink = mix(ink, blurred * 1.2, uOne.z * smoothstep(0.75, 0.1, wash));
  vec3 hue = ramp(pow(1.0 - wash, 1.2) * 1.1);
  float shown = ink * uTwo.x * smoothstep(0.02, 0.45, c.s.r) * open;
  float base = wash * uOne.w * open;
  if (uDark > 0.5) {
    vec3 under = (hue * 0.8 + 0.12 * wash * wash) * base * (1.0 - 0.45 * blurred * uTwo.x);
    o = vec4(mix(under, mix(hue, vec3(1), 0.2 + 0.65 * smoothstep(0.3, 0.9, wash)), shown), shown);
  } else {
    base = sqrt(wash) * base * 0.9;
    float a = shown + base * (1.0 - shown);
    o = vec4(mix(hue * base, hue * 0.5, shown), a);
  }
}`;

/** Draws the gradient style, or nothing without WebGL2. */
export const createGradient = (canvas: HTMLCanvasElement) =>
  glyphPainter(
    canvas,
    3,
    gridStyle(cell, print, (look) => ({
      one: [
        ["horizon", "rise", "pinch", "eclipse"].indexOf(look.shape),
        look.softness,
        look.depthBlur,
        look.glowOpacity,
      ],
      two: [look.glyphOpacity, 0, 0, 0],
    })),
  );
