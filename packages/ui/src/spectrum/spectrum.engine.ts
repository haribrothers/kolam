// Draws the spectrum with WebGL2. Everything is worked out from the pixel's place and the time.
import { shaderKit, shaderPainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { SpectrumLook } from "./styles";

const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform float uSpread, uPosition, uSoft, uStrength;
uniform vec3 uText;
// The colours in order from 0 to 1, stepped or running into each other.
vec3 ramp(float s) {
  float at = clamp(s, 0.0, 0.9999) * uCount - 0.5;
  float i = floor(at);
  float f = smoothstep(0.5 - 0.5 * uSoft - 0.08, 0.5 + 0.5 * uSoft + 0.08, at - i);
  return mix(uColors[int(max(i, 0.0))], uColors[int(min(i + 1.0, uCount - 1.0))], f);
}
// How far outside a triangle standing in a circle of radius r.
float prism(vec2 p, float r) {
  float k = sqrt(3.0);
  float side = r * k * 0.5;
  p.x = abs(p.x) - side;
  p.y = p.y + side / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * side, 0.0);
  return -length(p) * sign(p.y);
}
void main() {
  float wide = uResolution.x / uResolution.y;
  vec2 p = place();
  vec2 from = vec2(wide * uPosition, 0.5);
  vec2 q = p - from;
  float far = length(q);
  float t = uTime * 0.12;
  vec3 hue;
  float alpha;
  if (uStyle == 0) {
    // The prism turns, and the fan sways with the face the light leaves by.
    float sway = 0.1 * sin(t * 3.0);
    float fan = (0.35 + 1.1 * uSpread) * (1.0 + 0.08 * sin(t * 3.0 + 1.0));
    float angle = atan(q.y, q.x) - sway;
    float s = angle / fan + 0.5;
    float edge = 0.02 + 0.2 * uSoft;
    float inside = smoothstep(0.0, edge, s) * smoothstep(1.0, 1.0 - edge, s);
    // Fine streaks run out along the fan, as they do through real glass.
    float streak = 0.72 + 0.38 * noise(vec2(angle * 26.0, t * 2.0)) * noise(vec2(angle * 71.0, 4.0 - t));
    hue = ramp(s + 0.02 * sin(far * 5.0 - t * 4.0));
    alpha = inside * streak * mix(1.0, 0.42, smoothstep(0.0, 1.3 * wide, far)) * smoothstep(0.02, 0.16, far);
    // The beam comes in from the box's start, a little from below.
    vec2 way = normalize(vec2(1.0, -0.16));
    float along = dot(q, way);
    float off = abs(q.x * way.y - q.y * way.x);
    float beam = (exp(-off * off / 0.00002) + 0.28 * exp(-off / 0.014)) * smoothstep(0.02, -0.05, along);
    vec3 light = mix(uText, mix(uColors[1], uColors[2], 0.5), 0.35);
    float over = clamp(beam, 0.0, 1.0);
    hue = mix(hue, light, over);
    alpha = max(alpha, over);
    // The glass: a faint body, a bright rim, and colour inside on the side the light leaves by.
    float glass = prism(turned(t) * q, 0.17);
    float body = smoothstep(0.003, -0.003, glass);
    float rim = exp(-abs(glass) / 0.0028) + 0.35 * exp(-abs(glass) / 0.016);
    vec3 within = mix(light, ramp(s), smoothstep(-0.05, 0.1, q.x));
    hue = mix(hue, within, body * 0.8);
    alpha = mix(alpha, 0.2 + 0.4 * smoothstep(-0.1, 0.12, q.x) * inside, body);
    rim = min(rim, 1.0);
    hue = mix(hue, light, rim);
    alpha = max(alpha, rim * 0.9);
  } else if (uStyle == 1) {
    // Rays from one point: broad ones carry the colour, fine ones the sparkle.
    float angle = atan(q.y, q.x) / TAU;
    float turn = angle + t * 0.12;
    float lane = turn * 9.0;
    float broad = 0.5 + 0.5 * sin(TAU * lane + 2.2 * sin(TAU * turn * 2.0 + t));
    float fine = noise(vec2(cos(angle * TAU) * 22.0 + t, sin(angle * TAU) * 22.0 - t));
    hue = blend(turn + 0.12 * far - t * 0.1);
    float reach = exp(-far * (2.6 - 2.1 * uSpread));
    alpha = mix(pow(broad, mix(5.0, 1.2, uSoft)), 1.0, 0.16) * (0.55 + 0.7 * fine) * reach;
    float heart = exp(-far * 9.0);
    hue = mix(hue, mix(uColors[2], vec3(1), 0.35 * uDark), heart);
    alpha = max(alpha, heart);
  } else if (uStyle == 2) {
    // A wall of three-sided panes, each one colour, lit by a light that drifts past behind them.
    float size = 0.05 + 0.2 * uSpread;
    vec2 g = vec2(p.x / size, p.y / (size * 0.866));
    float row = floor(g.y);
    vec2 f = vec2(g.x + 0.5 * mod(row, 2.0), fract(g.y));
    float col = floor(f.x);
    f.x = fract(f.x);
    float up = step(abs(f.x - 0.5) * 2.0, f.y);
    float part = up > 0.5 ? 0.0 : (f.x < 0.5 ? -1.0 : 1.0);
    vec2 pane = vec2(col * 2.0 + part + 1.0, row);
    vec2 middle = vec2((pane.x - mod(row, 2.0)) * 0.5, row + (up > 0.5 ? 0.67 : 0.33)) * vec2(size, size * 0.866);
    float own = hash(pane + 11.0);
    hue = ramp(fract(middle.x / wide * 0.8 + middle.y * 0.35 + 0.22 * (own - 0.5) + 0.1 * sin(t * 2.0)));
    float lit = clouds(middle * 1.6 + vec2(t, -t * 0.6));
    alpha = (0.16 + 1.05 * smoothstep(0.3, 0.75, lit)) * (0.62 + 0.38 * own);
    // The lead between the panes.
    float a = abs(f.y - abs(f.x - 0.5) * 2.0) * 0.447;
    float lead = min(a, min(f.y, 1.0 - f.y)) * size;
    alpha *= 0.45 + 0.55 * smoothstep(0.0008, 0.0035, lead);
    hue = mix(hue, vec3(1), uDark * 0.18 * smoothstep(0.6, 0.85, lit));
  } else {
    // Long slivers of glass side by side: each bends the colours behind it by its own amount.
    vec2 s = turned(-0.42) * p;
    float size = 0.06 + 0.2 * uSpread;
    float lane = s.x / size + 0.6 * noise(vec2(s.x * 2.0, 3.0));
    float id = floor(lane);
    float f = fract(lane);
    float own = hash(vec2(id, 5.0));
    // Some slivers are broken across, at a slant.
    float cut = s.y * (1.2 + own) + (f - 0.5) * (own - 0.5) * 1.6 + own * 7.0 + t * (own - 0.5) * 0.7;
    float piece = floor(cut);
    float tone = hash(vec2(id, piece));
    float bend = (f - 0.5) * (0.5 + 0.5 * tone);
    hue = blend(0.35 * p.x / wide + 0.3 * p.y + 0.35 * tone + 0.22 * bend + t * 0.08);
    float shade = 0.5 + 0.5 * sin(f * 2.4 + tone * 6.0 + t * (1.0 + tone));
    alpha = 0.14 + 0.72 * mix(shade, shade * shade, 1.0 - uSoft) * (0.5 + 0.5 * tone);
    float edge = min(min(f, 1.0 - f) * size, min(fract(cut), 1.0 - fract(cut)) / (1.2 + own));
    float glint = exp(-edge / 0.0022);
    hue = mix(hue, mix(hue, vec3(1), 0.6 * uDark), glint);
    alpha = max(alpha, glint * (0.35 + 0.6 * tone));
  }
  show(hue, alpha * uStrength);
}`;

/** Draws the spectrum, or nothing without WebGL2. */
export const createSpectrum = (canvas: HTMLCanvasElement) =>
  shaderPainter<SpectrumLook>(canvas, fragmentShader, {
    colors: ({ color, color2, color3, color4, color5 }) =>
      [color, color2, color3, color4, color5].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings, palette }) => ({
      uText: palette.text.map((channel) => channel / 255),
      uStyle: ["refract", "burst", "mosaic", "shards"].indexOf(settings.style),
      uSpread: settings.spread,
      uPosition: settings.position,
      uSoft: settings.softness,
      uStrength: settings.strength,
    }),
  });
