// Liquid metal: a surface folded over itself by a few wide waves that bend each other. Its slope
// turns a room that is mostly dark, with one long soft window, so broad ribbons of silver fold
// between large black pools.
import { clamp } from "../../lib/background/background";
import { fluidKit, fluidShader } from "./fluid-shader.engine";

const fragmentShader = `${fluidKit}
uniform vec4 uShape, uMetal;
uniform vec2 uFold, uKey;
uniform float uFolds;
float surface(vec2 at) {
  vec2 p = at;
  float lift = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.z <= 0.0) break;
    float far = distance(at, w.xy);
    float front = w.z * 0.5;
    float ring = exp(-pow((far - front) / (0.13 * uMetal.w), 2.0)) * exp(-w.z * 1.1);
    lift += sin((far - front) * 42.0 / uMetal.w) * ring * 0.1 * uMetal.z * w.w;
  }
  float wake = trail(at);
  p += 0.05 * wake * vec2(sin(at.y * 22.0 + uTime * 2.0), cos(at.x * 22.0 - uTime * 1.7));
  vec2 q = (p + fromSeed()) * uFold * vec2(0.82, 1.1) / uShape.x;
  float t = uTime * uShape.y;
  float f = 1.0;
  for (float i = 1.0; i <= uFolds; i++) {
    q.x += 0.78 / f * sin(q.y * f * 0.9 + t * 0.8 + i * 1.9);
    q.y += 0.66 / f * sin(q.x * f * 0.8 - t * 0.6 + i * 2.7);
    f *= 1.55;
  }
  // A slower, wider swell decides where the metal gathers and where it leaves a pool.
  float wide = sin(p.x * 1.3 + uSeed + t * 0.2) * sin(p.y * 1.9 + uSeed * 1.7 - t * 0.15);
  return 0.42 * sin(q.x + q.y * 0.6) + 0.16 * sin(q.y * 1.5 - q.x * 0.5 + t * 0.3) + 0.2 * wide + lift;
}
// A colour as a tint: grey stays neutral, whether it is light or dark.
vec3 tint(vec3 c, float share) {
  return 1.0 + (c - max(c.r, max(c.g, c.b))) * share;
}
// What the metal shows as it turns: a dark wall for half of the way round, a crisp edge, a white
// window, satin grey with two thin lines in it, and the dark again.
vec3 room(float turn, float side, float blur) {
  float x = fract(turn);
  // A line is never thinner than a pixel, where it would break into dots.
  float least = min(0.9 * fwidth(turn), 0.06);
  float rise = smoothstep(0.46 - blur, 0.47 + blur, x);
  float fall = 1.0 - smoothstep(0.82 - blur * 0.5, 0.985, x);
  float satin = mix(1.0, 0.26 + 0.3 * side, smoothstep(0.54, 0.76, x)) * (0.82 + 0.18 * smoothstep(0.46, 0.53, x));
  float lines = exp(-pow((x - 0.645) / (max(0.006, least) + 0.05 * blur), 2.0)) * 0.85 + exp(-pow((x - 0.79) / (max(0.009, least) + 0.05 * blur), 2.0)) * 0.7;
  float bright = rise * fall * satin * (1.0 - lines * (1.0 - blur * 1.6));
  // A faint reflection deep in the dark keeps the pools from looking like holes.
  float deep = 0.05 * smoothstep(0.1, 0.0, abs(x - 0.24)) * side + 0.35 * exp(-pow((x - 0.415) / (max(0.005, least) + 0.05 * blur), 2.0)) * (0.3 + 0.7 * side);
  vec3 silver = tint(uColors[0], 0.8 * smoothstep(0.5, 0.66, x));
  silver *= tint(uColors[1], 0.8 * side * smoothstep(0.6, 0.8, x)) * tint(uColors[2], 0.8 * (1.0 - side) * smoothstep(0.56, 0.76, x));
  return vec3(0.011, 0.011, 0.012) + silver * (bright + deep);
}
void main() {
  vec2 at = place();
  float e = 0.0035;
  float h = surface(at);
  vec2 slope = vec2(surface(at + vec2(e, 0)) - h, surface(at + vec2(0, e)) - h) / e;
  vec3 n = normalize(vec3(-slope.x, slope.y, 1.0 / max(0.2 * uShape.z, 0.02)));
  float blur = 0.004 + 0.3 * uMetal.x * uMetal.x;
  vec2 light = normalize(vec2(0.35, 1.0) + uKey * uMetal.y * 1.6);
  // Near things slide over the metal as it bends, so the height counts as well as the slope.
  float turn = 0.42 + dot(n.xy, light) * 0.7 + h * 0.95;
  float side = smoothstep(-0.7, 0.7, n.x + 0.5 * sin(at.x * 1.7 + uSeed));
  vec3 c = room(turn, side, blur);
  // A keen glint where the metal faces the lamp, and a dark seam where it turns away.
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float lamp = max(dot(r, normalize(vec3(light * 0.75, 0.9))), 0.0);
  c += vec3(1.0) * pow(lamp, mix(220.0, 14.0, uMetal.x)) * mix(0.5, 0.2, uMetal.x);
  c *= 1.0 - 0.55 * pow(1.0 - n.z, 2.2);
  // Brushed metal: fine scratches that follow the ribbon.
  float brush = noise(vec2(h * 160.0, dot(at, normalize(slope.yx * vec2(-1.0, 1.0) + 1e-4)) * 6.0)) - 0.5;
  c *= 1.0 + brush * 0.5 * uMetal.x * uMetal.x;
  if (uDark < 0.5) c = mix(c, vec3(1.0), 0.06) * 1.06;
  c = c / (1.0 + 0.16 * c);
  finish(c * 1.1, 1.0);
}`;

/** Draws the chrome look, or nothing without WebGL2. */
export const createChrome = (canvas: HTMLCanvasElement) => {
  // The light turns slowly after the pointer, and back when it leaves.
  const turned = ({ x, y, near }: { x: number; y: number; near: number }, wide: number) => [
    clamp((x / wide - 0.5) * near * 1.6, -1, 1),
    clamp((0.5 - y) * near * 1.2, -1, 1),
  ];
  return fluidShader(canvas, fragmentShader, {
    fade: 1.4,
    splash: 4,
    trial: {
      uShape: [1, 1, 1, 0],
      uMetal: [0.3, 0.5, 0.5, 1],
      uFold: [3, 3],
      uFolds: 4,
    },
    uniforms: (look, { width, height }, moment) => ({
      uShape: [look.ribbonWidth, look.flow * 1.6, look.depth, 0],
      uMetal: [look.roughness, look.lightTurn, look.rippleStrength, look.rippleSize],
      uFold: [look.foldX, look.foldY],
      uFolds: Math.round(look.detail),
      uKey: turned(moment, width / height),
    }),
  });
};
