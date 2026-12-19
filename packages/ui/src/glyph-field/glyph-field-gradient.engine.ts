// One light over about half the box, white-hot at its heart, printed in glyphs: the brighter the
// light, the heavier the glyph.
import { glyphPainter, gridStyle } from "./glyph-field.engine";

// uOne: the shape, softness, depth blur, glow opacity. uTwo: glyph opacity.
// Slow swells push the edge of the light in and out. `horizon` is the rim of a great ball with the
// light lying over it; `eclipse` is brightest on one side, where the light comes past the edge.
const cell = `
vec4 cell(ivec2 c, vec2 p, float heat) {
  float aspect = uResolution.x / uResolution.y;
  vec2 d = vec2(p.x - 0.5 * aspect, p.y - 0.5);
  float t = uTime * 0.35;
  float flow = (cloud(d * 2.2 / uScale + vec2(t * 0.5, t * 0.9), 1) - 0.5) * uFlow;
  vec2 pull = vec2(uPointer.x - 0.5 * aspect, uPointer.y - 0.5) * min(uPointer.z, 1.0);
  float far;
  if (uOne.x < 0.5) {
    vec2 b = d - vec2(pull.x * 0.06, 2.02 - 0.1 * uScale + pull.y * 0.05);
    float r = length(b * vec2(0.82, 1.0)) - 1.78;
    far = r > 0.0 ? r / (0.62 * uScale) : -r / 0.5;
    far += 0.28 * abs(d.x) / aspect;
  } else if (uOne.x < 1.5) {
    float up = 0.56 - d.y;
    float wide = (0.16 + 0.5 * pow(max(1.0 - up, 0.0), 1.6)) * uScale;
    d.x += (soft(vec2(up * 2.6 - t * 2.4, 4.0), 5) - 0.5) * 0.5 * uFlow * up - pull.x * 0.3 * up;
    far = length(vec2(d.x / wide, up * 0.95 / uScale));
  } else if (uOne.x < 2.5) {
    float waist = (0.05 + 1.5 * d.y * d.y) * uScale;
    d.x -= pull.x * 0.25 + 0.1 * uFlow * sin(d.y * 5.0 + t * 1.5);
    far = abs(d.x) / (waist + 0.2 * uScale) * 0.9 + 0.35 * abs(d.y);
  } else {
    vec2 e = d - pull * 0.12;
    float r = length(e) - 0.3 * uScale;
    float side = 0.5 + 0.5 * dot(normalize(e + 1e-5), vec2(cos(t * 0.5 - 0.6), sin(t * 0.5 - 0.6)));
    far = r > 0.0 ? r / (0.42 * uScale) + 0.55 * (1.0 - side) : 0.12 - r * 14.0;
  }
  far += flow * 0.55;
  float light = exp(-pow(max(far, 0.0) * mix(1.75, 1.05, uOne.y), mix(2.6, 1.35, uOne.y)));
  float own = rnd(ivec3(c, 1));
  light *= 1.0 + uTwinkle * 0.45 * sin(uTime * (0.7 + 2.0 * own) + own * 40.0) * (1.0 - light * 0.6);
  light += heat * 0.5 * (0.35 + light);
  float grain = (rnd(ivec3(c, int(uTime * 0.6 + own * 20.0))) - 0.5) * 0.16;
  return vec4(light, 1.0 - light, light + grain, 0);
}`;

const print = `
void main() {
  vec2 p = torn(at());
  Cell c = find(p);
  float light = c.s.r;
  float ink = inkOf(c, vec2(0));
  if (uOne.z > 0.0) ink = mix(ink, glyphAt(int(c.s.b * 255.0 + 0.5), c.q, uLod + 2.6) * 1.2, uOne.z * smoothstep(0.75, 0.1, light));
  float open = room(p);
  float soft = pool(p).r;
  vec3 hue = ramp(pow(1.0 - light, 1.25) * 1.15);
  vec3 under = ramp(pow(1.0 - soft, 1.25) * 1.15);
  if (uDark > 0.5) {
    float hot = smoothstep(0.72, 1.0, light);
    float lit = smoothstep(0.015, 0.5, light) * ink * uTwo.x * open;
    float base = soft * soft * uOne.w * open;
    vec3 all = (hue * 1.3 + vec3(1.0, 0.96, 0.86) * hot * 1.1) * lit + (under + vec3(0.7, 0.6, 0.5) * smoothstep(0.8, 1.0, soft)) * base * 0.62;
    o = vec4(all, lit);
  } else {
    float a = smoothstep(0.015, 0.4, light) * ink * uTwo.x;
    float base = soft * sqrt(soft) * uOne.w * 0.75;
    float all = a + base * (1.0 - a);
    under = mix(under, uColors[1], 0.55 * smoothstep(0.55, 1.0, soft));
    vec3 heart = mix(hue, uColors[1] * 0.9, smoothstep(0.5, 1.0, light));
    o = vec4((heart * a + under * base * (1.0 - a)), all) * open;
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
