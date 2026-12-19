// Draws the embers with WebGL2, at half the canvas's resolution: the glow is soft, so it looks the
// same.
import { shaderKit, shaderPainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { EmberFieldLook } from "./styles";

const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform float uScale, uContrast, uSparks, uScan, uStrength;
void main() {
  vec2 p = place();
  vec2 q = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) * uScale;
  float t = uTime * 0.07;
  float heat;
  if (uStyle == 1) {
    // Waves roll up from the bottom, brightest at the crest and thinner the higher they get.
    float crest = q.y * 4.4 + 0.9 * sin(q.x * 2.3 + t * 2.0) + 1.9 * clouds(q * vec2(1.6, 2.2) + vec2(t, t * 2.0)) + t * 3.0;
    heat = pow(0.5 + 0.5 * sin(crest * 2.0), 1.3) * (0.3 + 0.55 * p.y) + 0.45 * clouds(q * 3.0 + vec2(0, t * 4.0));
  } else {
    if (uStyle == 2) {
      float far = length(q);
      q = turned(2.4 / (0.35 + far) + t * 1.4) * q * (1.0 + 0.1 * sin(t * 2.0));
    }
    // Clouds pushed about by clouds give the currents their curl.
    vec2 push = vec2(clouds(q * 1.6 + vec2(0, t)), clouds(q * 1.6 + vec2(5.2, 1.3 - t)));
    push = vec2(clouds(q * 1.8 + 2.6 * push + vec2(1.7, 9.2) + t), clouds(q * 1.8 + 2.6 * push + vec2(8.3, 2.8) - t));
    heat = clouds(q * 1.5 + 2.4 * push) * 1.15 + 0.35 * (push.x - 0.5);
  }
  heat = smoothstep(0.5 * uContrast * 0.75, 1.0 - 0.25 * uContrast, heat);
  float at = clamp(heat, 0.0, 1.0);
  vec3 hue = mix(uColors[2], uColors[0], smoothstep(0.0, 0.55, at));
  hue = mix(hue, uColors[1], smoothstep(0.5, 0.95, at));
  // A dark page lets the hottest parts whiten a little.
  hue = mix(hue, vec3(1), uDark * 0.25 * smoothstep(0.8, 1.0, at));
  float alpha = mix(0.08, 1.0, pow(at, 0.7 + 0.6 * uContrast));
  // Each spark rises in a lane of its own, and fades in and out on the way.
  float bright = 0.0;
  for (float i = 0.0; i < 3.0; i++) {
    vec2 lane = vec2(p.x * (7.0 + 3.0 * i), p.y * 1.6 + uTime * (0.1 + 0.035 * i) + 7.0 * i);
    float own = hash(vec2(floor(lane.x), i));
    lane.y += own * 5.0;
    vec2 cell = floor(lane);
    float pick = hash(cell + 3.7 * i);
    vec2 in_ = fract(lane) - vec2(0.5 + 0.25 * sin(uTime * 0.6 + own * 6.0 + lane.y * 2.0), 0.5);
    in_ /= vec2(7.0 + 3.0 * i, 1.6);
    float size = (0.0026 + 0.0045 * pick) / (1.0 + 0.25 * i);
    float life = smoothstep(0.5, 0.2, abs(fract(lane.y) - 0.5));
    bright += step(pick, uSparks * 0.8) * life * (exp(-dot(in_, in_) / (size * size)) + 0.22 * exp(-length(in_) / (size * 3.5)));
  }
  bright = min(bright, 1.0);
  hue = mix(hue, mix(uColors[1], vec3(1), uDark * 0.5), bright);
  alpha = max(alpha, bright);
  // The scan lines belong to the screen, not to the picture, so they never move.
  float line = 0.5 + 0.5 * cos(gl_FragCoord.y / uPx * TAU / 4.0);
  vec2 corner = abs(p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  alpha *= 1.0 - uScan * (0.45 * line + 0.5 * pow(max(corner.x, corner.y), 6.0));
  show(hue, alpha * uStrength);
}`;

/** Draws the ember field, or nothing without WebGL2. */
export const createEmberField = (canvas: HTMLCanvasElement) =>
  shaderPainter<EmberFieldLook>(canvas, fragmentShader, {
    detail: 0.5,
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings }) => ({
      uStyle: ["currents", "wave", "swirl"].indexOf(settings.style),
      uScale: settings.scale,
      uContrast: settings.contrast,
      uSparks: settings.sparks,
      uScan: settings.finish === "crt" ? 1 : 0,
      uStrength: settings.strength,
    }),
  });
