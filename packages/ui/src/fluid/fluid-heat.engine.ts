// Waves of heat: arcs that open one after another round a point on an edge. Each is hot at its
// front and cools behind it, and the whole cools as it rises. Coarse grain keeps the wide, soft
// bands from looking flat.
import { fluidKit, fluidShader } from "./fluid-shader.engine";

const fragmentShader = `${fluidKit}
uniform vec4 uArc, uWarm;
uniform vec4 uFrom;
vec3 thermal(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  vec3 c = mix(uColors[0], uColors[1], smoothstep(0.0, 1.0, t));
  c = mix(c, uColors[2], smoothstep(1.0, 2.0, t));
  c = mix(c, uColors[3], smoothstep(2.0, 3.0, t));
  return mix(c, uColors[4], smoothstep(3.0, 4.0, t));
}
void main() {
  vec2 at = place();
  float wide = uResolution.x / uResolution.y;
  float warmed = trail(at);
  vec2 air = vec2(noise(at * 9.0 + vec2(0.0, uTime * 1.3)), noise(at * 9.0 + vec2(7.3, uTime * 1.5))) - 0.5;
  vec2 p = at + air * 0.035 * uWarm.y;
  vec2 slow = vec2(noise(p * 1.3 + fromSeed() + uTime * 0.07), noise(p * 1.3 - fromSeed() - uTime * 0.06)) - 0.5;
  p += slow * 0.07;
  p += (p - uPointer.xy) * warmed * 0.22;
  vec2 d = (p - uFrom.xy * vec2(wide, 1.0)) * turned(uFrom.z);
  // Along the way it rises, and across it.
  d.x /= uArc.y;
  float far = length(d);
  float round = abs(atan(d.x, -d.y)) / 3.14159;
  float fan = uFrom.w > 0.5 ? 1.0 : smoothstep(uArc.x * 0.62 + 0.1, uArc.x * 0.62 - 0.16, round);
  float ring = far / (0.4 * uArc.z) - uTime * 0.16;
  float id = floor(ring);
  float in_ = fract(ring);
  float own = hash(vec2(id, uSeed));
  float crisp = mix(0.3, 0.015, uArc.w);
  // A sharp front, then a long cooling tail toward the source.
  float arc = pow(smoothstep(-0.05, 0.95, in_), 1.5) * smoothstep(1.0, 1.0 - crisp, in_);
  arc = mix(arc, 1.0, uWarm.x * 0.3);
  float reach = exp(-far * far * 0.75);
  float heat = arc * (0.82 + 0.3 * own) * (0.3 + 0.75 * reach) * fan;
  heat += 0.28 * warmed;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.z <= 0.0) break;
    float front = far - w.z * 0.5;
    float push = w.w * fan * smoothstep(0.0, 0.25, w.z) * exp(-w.z * 0.9);
    // It drives a thin cool gap ahead of it, so it shows even where everything is already hot.
    heat *= 1.0 - min(push, 1.0) * 0.8 * exp(-pow((front - 0.035) / 0.03, 2.0));
    heat += 0.6 * push * smoothstep(0.02, -0.02, front) * exp(min(front, 0.0) * 7.0);
  }
  float haze = uWarm.z * (0.2 * exp(-far * 0.9) + 0.07);
  float grain = hash(floor(gl_FragCoord.xy / max(1.0, uPx)) + 0.71) - 0.5;
  heat = heat + haze + grain * uFinish.y * 0.2;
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
  left: [-0.02, 0.5, Math.PI / 2, 0],
  right: [1.02, 0.5, -Math.PI / 2, 0],
  center: [0.5, 0.5, 0, 1],
} as const;

/** Draws the heat look, or nothing without WebGL2. */
export const createHeat = (canvas: HTMLCanvasElement) =>
  fluidShader(canvas, fragmentShader, {
    more: ({ color4, color5 }) => [color4, color5],
    fade: 1.8,
    splash: 5,
    trial: { uArc: [1, 1, 1, 0.5], uWarm: [0.5, 0, 0.5, 0], uFrom: [0.5, 1, 0, 0], uCount: 5 },
    uniforms(look) {
      const [x, y, turn, whole] = froms[look.source];
      return {
        uArc: [look.spread, look.stretch, look.spacing, look.sharpness],
        uWarm: [look.fill, look.shimmer, look.haze, { even: 0, hot: 1, cool: -1 }[look.warmth]],
        uFrom: [x, y, turn + (look.tilt * Math.PI) / 180, whole],
      };
    },
  });
