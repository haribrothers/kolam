// Waves of heat: crescents that leave a point on an edge one after another and grow as they
// travel. Each is hottest in its middle and steps down through the colours to its pointed ends,
// with dark ground before the next. Film grain keeps the soft steps from looking flat.
import { fluidKit, fluidShader } from "./fluid-shader.engine";

const fragmentShader = `${fluidKit}
uniform vec4 uArc, uWarm;
uniform vec4 uFrom;
// The five colours in soft steps rather than one even slide.
vec3 thermal(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(0.2, 0.9, t));
  c = mix(c, uColors[2], smoothstep(1.15, 1.85, t));
  c = mix(c, uColors[3], smoothstep(2.1, 2.9, t));
  return mix(c, uColors[4], smoothstep(3.1, 3.9, t));
}
// Film grain, mixed from whole numbers so that no weave shows in the wide, even parts.
float film(uvec2 at) {
  uint n = at.x * 1597334677u ^ at.y * 3812015801u;
  n = (n ^ (n >> 15)) * 2246822519u;
  n = (n ^ (n >> 13)) * 3266489917u;
  return float(n >> 8) / 16777216.0;
}
void main() {
  vec2 at = place();
  float wide = uResolution.x / uResolution.y;
  float warmed = trail(at);
  vec2 air = vec2(noise(at * 9.0 + vec2(0.0, uTime * 1.3)), noise(at * 9.0 + vec2(7.3, uTime * 1.5))) - 0.5;
  vec2 p = at + air * 0.035 * uWarm.y;
  vec2 slow = vec2(noise(p * 1.3 + fromSeed() + uTime * 0.07), noise(p * 1.3 - fromSeed() - uTime * 0.06)) - 0.5;
  p += slow * 0.16;
  p += (p - uPointer.xy) * warmed * 0.22;
  vec2 d = (p - uFrom.xy * vec2(wide, 1.0)) * turned(uFrom.z);
  // Along the way it rises, and across it.
  d.x /= uArc.y;
  float far = length(d);
  float ring = pow(far, 0.8) / (0.21 * uArc.z) - uTime * 0.2;
  float id = floor(ring);
  float own = hash(vec2(mod(id, 64.0), uSeed));
  float other = hash(vec2(mod(id, 64.0), uSeed + 5.0));
  float closed = smoothstep(0.8, 1.0, uArc.x);
  float open = mix(0.3, 3.2, uArc.x);
  float round = atan(d.x, -d.y);
  // How far into the fan this is, for what lies between the crescents.
  float fan = uFrom.w > 0.5 ? 1.0 : mix(smoothstep(1.25, 0.3, abs(round) / open), 1.0, closed);
  // Each leans its own way; from the middle of the box each leaves in a direction of its own.
  float side = round - (own - 0.5) * 0.75 * (1.0 - closed) - uFrom.w * id * 2.4;
  side = abs(mod(side + 3.14159, 6.28319) - 3.14159) / (open * (0.8 + 0.4 * other));
  // Thick in the middle and drawn out to a point at both ends; at its widest the ends meet.
  float body = mix(pow(clamp(1.0 - side * side, 0.0, 1.0), 1.25), 1.0, closed);
  // The front is crisp and lies close to the core, and it cools more slowly behind.
  float into = fract(ring) - 0.5 + 0.12 * (1.0 - body);
  float thick = body * (0.4 + 0.1 * own);
  into = 1.0 - (into > 0.16 * body ? (into - 0.16 * body) / (thick * 0.55) : (0.16 * body - into) / (thick * 1.3));
  into = body > 0.004 ? clamp(into, 0.0, 1.0) : 0.0;
  float edge = mix(0.7, 0.1, uArc.w);
  float heat = smoothstep(0.0, edge, into) * (0.1 + 0.9 * pow(into, 1.35)) * (0.5 + 0.5 * body);
  heat *= (0.86 + 0.22 * other) * mix(1.08, 0.72, smoothstep(0.2, 1.3, far));
  // What is left between them glows a little far from the source, and not at all near it.
  heat = max(heat, uWarm.x * (uDark > 0.5 ? 0.42 : 0.25) * smoothstep(0.35, 1.3, far) * fan);
  heat += (0.1 + 0.35 * into) * warmed;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.z <= 0.0) break;
    float front = far - 0.05 - w.z * 0.5;
    float push = w.w * smoothstep(0.0, 0.25, w.z) * exp(-w.z * 0.8) * fan;
    // It drives a thin cool gap ahead of it, so it shows even where everything is already hot.
    heat *= 1.0 - min(push, 1.0) * 0.85 * exp(-pow((front - 0.04) / 0.035, 2.0));
    heat += 0.75 * push * smoothstep(0.015, -0.015, front) * exp(min(front, 0.0) * 8.0);
  }
  heat += uWarm.z * 0.12 * smoothstep(0.1, 0.9, far) * exp(-far * 0.8) * fan;
  float grain = film(uvec2(gl_FragCoord.xy / max(1.0, uPx))) - 0.5;
  heat += grain * uFinish.y * 0.26 * smoothstep(0.0, 0.12, heat);
  heat = clamp(heat, 0.0, 1.0);
  float tone = clamp(heat + uWarm.w * 0.16, 0.0, 1.0);
  vec3 c = thermal(smoothstep(0.02, 1.0, tone));
  if (uDark > 0.5) c *= 1.0 + 0.4 * smoothstep(0.45, 0.8, tone);
  // The hottest part burns past its own colour.
  c = mix(c, vec3(1.0, 0.95, 0.82), smoothstep(0.72, 1.0, tone) * (uDark > 0.5 ? 0.6 : 0.35));
  float a = smoothstep(0.0, uDark > 0.5 ? 0.55 : 0.35, heat);
  finish(c, a);
}`;

const froms = {
  bottom: [0.5, 1.04, 0, 0],
  top: [0.5, -0.04, Math.PI, 0],
  left: [-0.02, 0.5, -Math.PI / 2, 0],
  right: [1.02, 0.5, Math.PI / 2, 0],
  center: [0.5, 0.5, 0, 1],
} as const;

/** Draws the heat look, or nothing without WebGL2. */
export const createHeat = (canvas: HTMLCanvasElement) =>
  fluidShader(canvas, fragmentShader, {
    more: ({ color4, color5 }) => [color4, color5],
    fade: 1.8,
    splash: 5,
    trial: { uArc: [0.3, 1.4, 1, 0.5], uWarm: [0.5, 0, 0.5, 0], uFrom: [0.5, 1, 0, 0], uCount: 5 },
    uniforms(look) {
      const [x, y, turn, whole] = froms[look.source];
      return {
        uArc: [look.spread, look.stretch, look.spacing, look.sharpness],
        uWarm: [look.fill, look.shimmer, look.haze, { even: 0, hot: 1, cool: -1 }[look.warmth]],
        uFrom: [x, y, turn + (look.tilt * Math.PI) / 180, whole],
      };
    },
  });
