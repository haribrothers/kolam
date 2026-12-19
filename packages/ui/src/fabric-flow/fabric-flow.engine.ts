// Draws the cloth with WebGL2, at half the canvas's resolution: it is soft, so it looks the same.
import { shaderKit, shaderPainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { FabricFlowLook } from "./styles";

// foldAt gives the cloth's height at a place; its slope is what the light falls on.
const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform float uScale, uAngle, uDepth, uShine, uStrength;
float foldAt(vec2 q) {
  float t = uTime * 0.12;
  q += 0.32 * vec2(sin(q.y * 1.7 + t * 2.1), cos(q.x * 1.3 - t * 1.7));
  float h = sin(q.x * 3.0 + 1.5 * sin(q.y * 1.1 + t * 1.6) + 2.2 * noise(q * vec2(1.1, 0.5) + t));
  return h + 0.35 * sin(q.x * 7.0 - q.y * 1.6 + 2.0 * noise(q * 1.7 - t) + t * 2.0);
}
void main() {
  vec2 p = place();
  float wide = uResolution.x / uResolution.y;
  vec2 mid = p - vec2(0.5 * wide, 0.5);
  vec2 q = turned(uAngle) * mid * uScale * 2.1;
  float t = uTime * 0.12;
  float edge = 1.0;
  if (uStyle == 2) {
    // Each slat shows the cloth a little further on, and rounds off towards its edges.
    float at = q.x * 3.6;
    float slat = floor(at);
    float across = fract(at) - 0.5;
    q = vec2(slat * 0.28 + across * 0.16, q.y + 0.9 * hash(vec2(slat, 3.0)) + 0.1 * sin(t * 3.0 + slat));
    edge = smoothstep(0.5, 0.42, abs(across)) * (0.72 + 0.5 * (0.5 - across));
  }
  vec2 e = vec2(0.02, 0);
  float h = foldAt(q);
  vec2 slope = vec2(foldAt(q + e.xy) - h, foldAt(q + e.yx) - h) / e.x;
  vec3 n = normalize(vec3(-slope * 0.2 * uDepth, 1));
  float lit = dot(n, normalize(vec3(-0.5, -0.45, 0.75)));
  float gleam = pow(max(dot(reflect(vec3(0, 0, -1), n), normalize(vec3(-0.35, -0.4, 0.85))), 0.0), 14.0);
  vec3 hue = blend(h * 0.13 + q.y * 0.12 + t * 0.2);
  float alpha = 1.0;
  if (uStyle == 1) {
    // Satin: long bright bands with a deep shade beside them.
    float band = pow(0.5 + 0.5 * sin(h * 2.6 + q.y * 1.5), 5.0);
    hue *= 0.5 + 0.62 * lit;
    hue = mix(hue, vec3(1), (band * 0.75 + gleam * 0.5) * uShine);
  } else if (uStyle == 3) {
    // Sheer layers hung one behind another, each thicker where it gathers.
    alpha = 0.0;
    hue = vec3(0);
    for (float i = 0.0; i < 4.0; i++) {
      vec2 s = q + vec2(i * 1.7, i * 0.9);
      float fall = sin(s.x * (3.2 + i * 1.1) + 1.3 * sin(s.y * 1.2 + t * (2.0 - i * 0.3)) + i + t);
      float gather = 0.06 + 0.5 * pow(0.5 + 0.5 * fall, 4.0) + 0.35 * uShine * pow(0.5 + 0.5 * fall, 24.0);
      vec3 sheet = uColors[int(mod(i, uCount))] * (0.8 + 0.35 * fall);
      hue = mix(hue, sheet, alpha + gather > 0.0 ? gather / (alpha + gather) : 0.0);
      alpha += (1.0 - alpha) * gather;
    }
  } else if (uStyle == 4) {
    // Bold stripes that bend with the folds.
    float at = h * 0.3 + q.x * 0.8;
    float stripe = fract(at * 1.5);
    float near = fwidth(at * 1.5);
    vec3 own = uColors[int(mod(floor(at * 1.5), uCount))];
    vec3 next = uColors[int(mod(floor(at * 1.5) + 1.0, uCount))];
    hue = mix(own, next, smoothstep(1.0 - max(near, 0.03), 1.0, stripe));
    hue *= 0.7 + 0.4 * lit + 0.12 * stripe;
    hue = mix(hue, vec3(1), gleam * uShine * 0.6);
  } else if (uStyle == 5) {
    // The colour turns with the slope, as shot silk does.
    hue = blend(n.x * 0.75 + n.y * 0.45 + h * 0.08 + t * 0.25);
    hue *= 0.66 + 0.46 * lit;
    hue = mix(hue, vec3(1), (gleam * 0.8 + 0.18 * pow(1.0 - n.z, 1.2)) * uShine);
  } else {
    hue *= 0.46 + 0.68 * lit;
    hue = mix(hue, vec3(1), gleam * uShine);
    hue *= uStyle == 2 ? edge : 1.0;
  }
  // The thread: too fine to see as lines, enough to keep the cloth from looking like paint.
  hue *= 1.0 + 0.03 * (noise(gl_FragCoord.xy * vec2(0.9, 0.22)) - 0.5);
  show(hue, alpha * uStrength);
}`;

const looks = ["sheen", "satin", "sliced", "veil", "bends", "iridescent"];

/** Draws the fabric flow, or nothing without WebGL2. */
export const createFabricFlow = (canvas: HTMLCanvasElement) =>
  shaderPainter<FabricFlowLook>(canvas, fragmentShader, {
    detail: 0.5,
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings }) => ({
      uStyle: looks.indexOf(settings.style),
      uScale: settings.scale,
      uAngle: (settings.angle * Math.PI) / 180,
      uDepth: settings.depth,
      uShine: settings.shine,
      uStrength: settings.strength,
    }),
  });
