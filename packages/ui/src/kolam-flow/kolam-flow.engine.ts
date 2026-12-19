// Draws the flowing lines with WebGL2, at three quarters of the canvas's resolution: lines need a
// little more of it than soft colour does.
import { shaderKit, shaderPainter } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { KolamFlowLook } from "./styles";

// Distances are in box heights. uWidth is half a line's width. ink() is how much of a line covers
// a pixel so far from its middle, with its glow.
const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform float uLines, uWidth, uBend, uAngle, uGlow, uStrength;
float ink(float far, float width) {
  float px = 1.0 / uResolution.y;
  return smoothstep(width + px, max(width - px, 0.0), far) + uGlow * 0.35 * exp(-far / (width * 4.0 + px));
}
void main() {
  vec2 p = place();
  vec2 mid = vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec2 q = turned(uAngle) * (p - mid);
  float t = uTime * 0.1;
  // The lines near the pointer lean towards it.
  vec2 hand = turned(uAngle) * (uPointer.xy - mid);
  vec2 away = q - hand;
  float pull = uPointer.z * exp(-dot(away, away) * 7.0);
  q.y -= away.y * pull * 0.75;
  vec3 hue = vec3(0);
  float alpha = 0.0;
  if (uStyle < 2) {
    // One coordinate runs across the stream; each whole number of it is a line.
    float swing = 0.16 * uBend * sin(q.x * 2.1 + t * 3.0) + 0.07 * uBend * sin(q.x * 4.7 - t * 4.1)
      + 0.2 * uBend * (noise(q * vec2(1.4, 2.0) + vec2(t * 1.5, t)) - 0.5);
    float gather = 1.0;
    if (uStyle == 1) {
      float knot = q.x * 1.9 + t * 0.6;
      gather = 0.07 + 0.93 * pow(abs(sin(knot * 1.5708)), 1.2);
      swing = 0.1 * uBend * sin(q.x * 1.6 + t * 2.0);
    }
    float v = (q.y + swing) / gather;
    float at = v * uLines / (uStyle == 1 ? 0.9 : 1.2);
    float line = floor(at + 0.5);
    float far = abs(at - line) / max(length(vec2(dFdx(at), dFdy(at))) * uResolution.y, 1e-3);
    float within = uStyle == 1 ? smoothstep(0.46, 0.4, abs(v)) : 1.0;
    float width = uWidth * (0.65 + 0.7 * hash(vec2(line, 1.0)));
    alpha = ink(far, width) * within * (0.5 + 0.5 * sin(q.x * 1.3 + line * 1.9 + t * 4.0) * 0.6 + 0.2);
    hue = blend(line / uLines + q.x * 0.15 + t * 0.15);
  } else if (uStyle == 2) {
    for (float i = 0.0; i < uLines; i++) {
      float own = hash(vec2(i, 7.0));
      float y = (i + 0.5) / uLines - 0.5;
      y = y * 0.5 + 0.2 * uBend * sin(q.x * (1.2 + own) + t * (2.0 + own * 2.0) + own * 4.0) * (0.4 + own)
        + 0.05 * uBend * sin(q.x * (5.0 + own * 6.0) - t * 5.0 + i);
      float far = abs(q.y - y) * 0.8;
      float cover = ink(far, uWidth * (0.4 + 0.9 * own)) * (0.35 + 0.65 * hash(vec2(i, 2.0)));
      hue += blend(own) * cover;
      alpha += cover;
    }
    hue /= max(alpha, 1e-3);
    alpha = 1.0 - exp(-alpha * 1.3);
  } else {
    // Pairs of strands wind round each other; the one in front covers the one behind.
    float pairs = max(2.0, floor(uLines / 5.0));
    for (float i = 0.0; i < pairs; i++) {
      float y = (i + 0.5) / pairs - 0.5 + 0.06 * uBend * sin(q.x * 1.7 + t * 2.0 + i * 2.1);
      float wind = q.x * (6.5 + 2.0 * hash(vec2(i, 4.0))) + t * 5.0 + i * 1.7;
      for (float s = 0.0; s < 3.0; s++) {
        float turn = wind + s * TAU / 3.0;
        float depth = 0.5 + 0.5 * cos(turn);
        float slope = cos(turn) * 0.55 / pairs * 6.0;
        float far = abs(q.y - y - sin(turn) * 0.36 / pairs * (0.6 + 0.4 * uBend)) / sqrt(1.0 + slope * slope * 0.3);
        float width = uWidth * (0.8 + 0.8 * depth);
        float cover = min(ink(far, width), 1.0) * (0.45 + 0.55 * depth);
        // A gap either side of the front strand shows it passing over.
        float gap = smoothstep(width * 2.4, width * 1.6, far) * step(0.5, depth);
        alpha *= 1.0 - gap * 0.9;
        vec3 strand = blend((i + s) / 3.0 + 0.05 * sin(turn)) * (0.75 + 0.3 * depth);
        hue = mix(hue, strand, cover / max(cover + alpha * (1.0 - cover), 1e-3));
        alpha += (1.0 - alpha) * cover;
      }
    }
  }
  show(hue, min(alpha, 1.0) * uStrength);
}`;

const looks = ["lines", "pinched", "fibres", "twists"];

/** Draws the kolam flow, or nothing without WebGL2. */
export const createKolamFlow = (canvas: HTMLCanvasElement) =>
  shaderPainter<KolamFlowLook>(canvas, fragmentShader, {
    detail: 0.75,
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings, height, pointer }) => ({
      uStyle: looks.indexOf(settings.style),
      uLines: settings.count,
      uWidth: settings.lineWidth / 2 / height,
      uBend: settings.bend,
      uAngle: (settings.angle * Math.PI) / 180,
      uGlow: settings.glow,
      uStrength: settings.strength,
      ...(settings.followPointer ? {} : { uPointer: [pointer.x, 0, 0] }),
    }),
  });
