// Draws the corridor with WebGL2. A pixel's distance from the far end gives its depth: twice as far
// from it is half as deep.
import { shaderKit, shaderPainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { LightCorridorLook } from "./styles";

const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform float uDensity, uThick, uGlow, uLean, uStrength;
// A lit line: f runs 0 to 1 across one step, w is half its width there, soft is how far it spills.
float lit(float f, float w, float soft) {
  float off = abs(f - 0.5);
  return smoothstep(w * 1.5, w * 0.5, off) + uGlow * 0.55 * exp(-off / soft);
}
void main() {
  float wide = uResolution.x / uResolution.y;
  vec2 p = place();
  vec2 middle = vec2(wide * 0.5, 0.5);
  vec2 end = middle + (uPointer.xy - middle) * uLean * 0.55 * uPointer.z;
  float t = uTime * 0.35;
  vec3 hue;
  float alpha;
  if (uStyle == 3) {
    // A road under a low glow. The far end is the horizon.
    end.y = mix(0.45, end.y, 0.4);
    float down = p.y - end.y;
    float depth = 0.16 / max(abs(down), 0.0015);
    float across = (p.x - end.x) / max(down, 0.0015) * 0.16 * 2.2;
    float run = depth * 1.4 * uDensity + t * 2.2;
    float px = depth * 0.02;
    float w = 0.045 * uThick;
    float near = smoothstep(9.0, 0.6, depth);
    float ground = step(0.0, down);
    float edge = min(abs(abs(across) - 0.95), abs(abs(across) - 1.02));
    float sides = smoothstep(w + px, w * 0.3, edge) + uGlow * 0.4 * exp(-edge / 0.12);
    float dash = smoothstep(w + px, w * 0.4, abs(across)) * smoothstep(0.46, 0.4, abs(fract(run) - 0.5));
    // Tail lights and head lights stream along their own lanes.
    float lane = abs(abs(across) - 0.48);
    float way = across < 0.0 ? -1.0 : 1.0;
    float car = pow(fract(depth * 0.32 * uDensity + way * t * 1.5 + (way > 0.0 ? 0.3 : 0.0)), way > 0.0 ? 5.0 : 4.0);
    float trail = smoothstep(0.16, 0.0, lane) * car;
    // Lamps at the roadside: posts of light that pass.
    float post = fract(run * 0.5);
    float lamps = exp(-pow((abs(across) - 1.5) / 0.06, 2.0)) * smoothstep(0.62, 0.9, post) * smoothstep(1.0, 0.94, post);
    float shine = uGlow * 0.16 * exp(-abs(across) * 0.8);
    hue = mix(uColors[0], uColors[1], clamp(dash + lamps + (way < 0.0 ? trail : 0.0), 0.0, 1.0));
    hue = mix(hue, uColors[2], way > 0.0 ? min(trail, 1.0) * 0.8 : 0.0);
    alpha = ground * near * clamp(sides + dash + trail + lamps + shine, 0.0, 1.0);
    // The glow over the horizon, and a few streaks of cloud in it.
    float sky = exp(-abs(down) * mix(16.0, 7.0, uGlow)) * exp(-pow((p.x - end.x) / (wide * 0.55), 2.0));
    sky *= 0.8 + 0.3 * noise(vec2(p.x * 2.0 + t * 0.2, p.y * 26.0));
    float far = ground > 0.5 ? exp(-down * 22.0) * 0.8 : 1.0;
    hue = mix(hue, mix(uColors[1], uColors[2], smoothstep(0.0, 0.22, -down)), clamp(sky * far * 1.3 - alpha * 0.6, 0.0, 1.0));
    alpha = max(alpha, sky * far);
  } else {
    // Near rings sit round the middle of the box and far ones round the end, so the corridor bends.
    vec2 q = p - end;
    vec2 shape = vec2(uStyle == 0 ? min(wide * 0.62, 1.15) : 1.0, 1.0);
    float size = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 b = abs(q) / shape;
      size = uStyle == 0 ? pow(pow(b.x, 7.0) + pow(b.y, 7.0), 1.0 / 7.0) : length(b);
      q = p - mix(end, middle, clamp(size * 1.6, 0.0, 1.0));
    }
    size = max(size, 0.0004);
    float deep = -log2(size);
    float angle = atan(q.y, q.x) / TAU;
    // Lines thinner than a pixel dim instead of breaking up.
    float px = 1.5 / (uResolution.y * size * 0.69);
    float fog = smoothstep(0.0, 0.16, size) * smoothstep(5.5, 2.5, deep);
    if (uStyle == 0) {
      float run = deep * 1.6 * uDensity + t * 0.8;
      float id = floor(run);
      float own = hash(vec2(id, 3.0));
      hue = blend((id + 0.5) / 7.0 + 0.1 * own);
      float ring = lit(fract(run), 0.045 * uThick + px * uDensity, 0.13);
      // Light lies along the walls between the rings, strongest by the ring it comes from.
      float wall = uGlow * 0.3 * pow(1.0 - abs(fract(run) - 0.5) * 2.0, 2.0);
      // The corners run down the hall, faint.
      vec2 b = abs(q) / shape;
      float corner = uGlow * 0.28 * exp(-abs(b.x - b.y) / (size * 0.03));
      float pulse = 0.72 + 0.28 * sin(id * 1.3 + t);
      alpha = (ring * pulse + wall + corner) * fog;
    } else if (uStyle == 1) {
      // Stairs of light wind down, two turns closer at each step.
      float run = deep * 0.9 * uDensity + t * 0.5;
      float arm = angle * 3.0 + run * 1.5;
      float id = floor(arm);
      float f = fract(arm);
      hue = blend(id / 3.0 + run * 0.12);
      float fine = angle * 24.0 + run * 12.0;
      float stairs = 0.7 + 0.3 * smoothstep(0.1, 0.5, abs(fract(fine) - 0.5) * 2.0);
      float band = smoothstep(0.0, 0.5, f) * smoothstep(1.0, 0.94, f);
      float edge = exp(-abs(f - 0.93) / (0.02 * uThick + px * 0.5));
      alpha = (band * stairs * (0.25 + 0.5 * uGlow) + edge) * fog;
    } else {
      // Streaks in lanes down the well's wall, each falling at its own pace.
      alpha = 0.0;
      hue = uColors[0];
      for (float layer = 0.0; layer < 2.0; layer++) {
        float count = floor(46.0 * uDensity) * (1.0 + layer * 0.6);
        float lane = (angle + 0.5 + 0.02 * sin(deep * 2.0)) * count;
        float id = mod(floor(lane), count);
        float own = hash(vec2(id, 7.0 + layer));
        float run = deep * (0.22 + 0.14 * own) + t * (0.22 + 0.4 * own) + own * 9.0;
        float tail = pow(1.0 - fract(run), 3.0) * smoothstep(0.0, 0.04, fract(run));
        float body = smoothstep(0.5, 0.5 - 0.35 * min(uThick, 1.4), abs(fract(lane) - 0.5) + 0.08);
        float one = tail * body * step(0.35, own);
        hue = mix(hue, blend(own * 1.7 + layer * 0.3), step(alpha, one));
        alpha = max(alpha, one);
      }
      float rim = uGlow * 0.5 * exp(-abs(size - 0.12) / 0.05);
      hue = mix(hue, uColors[1], clamp(rim - alpha, 0.0, 1.0));
      alpha = max(alpha * 1.1, rim) * smoothstep(0.0, 0.1, size);
    }
    // A little light waits at the end.
    float there = uGlow * 0.5 * exp(-size * 16.0);
    hue = mix(hue, uColors[1], there);
    alpha = max(alpha, there);
  }
  hue = mix(hue, vec3(1), uDark * 0.18 * smoothstep(0.7, 1.0, alpha));
  show(hue, alpha * uStrength);
}`;

/** Draws the corridor, or nothing without WebGL2. */
export const createLightCorridor = (canvas: HTMLCanvasElement) =>
  shaderPainter<LightCorridorLook>(canvas, fragmentShader, {
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings }) => ({
      uStyle: ["corridor", "spiral", "fall", "road"].indexOf(settings.style),
      uDensity: settings.density,
      uThick: settings.thickness,
      uGlow: settings.glow,
      uLean: settings.lean,
      uStrength: settings.strength,
    }),
  });
