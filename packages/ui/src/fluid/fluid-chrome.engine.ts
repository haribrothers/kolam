// Liquid metal: a surface folded over itself by waves that bend each other. Its slope turns a
// room of soft boxes and dark walls, which is what the metal shows.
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
  vec2 q = (p * 1.15 + fromSeed()) * uFold * 1.25 / uShape.x;
  float t = uTime * uShape.y;
  float f = 1.0;
  for (float i = 1.0; i <= uFolds; i++) {
    q.x += 0.78 / f * sin(q.y * f * 0.9 + t * 0.8 + i * 1.9);
    q.y += 0.66 / f * sin(q.x * f * 0.8 - t * 0.6 + i * 2.7);
    f *= 1.55;
  }
  return 0.5 * sin(q.x + q.y * 0.6) + 0.22 * sin(q.y * 1.7 - q.x * 0.4 + t * 0.3) + lift;
}
// What the metal shows as it turns: dark wall, a sharp horizon, a long bright ceiling, dark again.
vec3 room(float turn, float side, float blur) {
  float x = fract(turn);
  float rise = smoothstep(0.34 - blur, 0.36 + blur, x);
  float fall = smoothstep(0.97, 0.66 - blur * 0.3, x);
  float bright = rise * fall;
  float second = smoothstep(0.05 + blur * 0.6, 0.0, abs(x - 0.17)) * 0.5;
  float sheen = 0.62 + 0.38 * smoothstep(0.36, 0.5, x) * smoothstep(0.8, 0.5, x);
  vec3 c = vec3(0.012, 0.013, 0.017) + uColors[0] * 0.3 * smoothstep(0.34, 0.05, x) * smoothstep(0.0, 0.08, x);
  c += vec3(0.9, 0.92, 0.96) * second * (0.4 + 0.6 * side);
  vec3 silver = mix(vec3(0.93, 0.95, 0.99), uColors[0], 0.4 * smoothstep(0.55, 0.95, x));
  silver = mix(silver, uColors[1], 0.6 * side * smoothstep(0.5, 0.75, x));
  silver = mix(silver, uColors[2], 0.6 * (1.0 - side) * smoothstep(0.62, 0.9, x));
  c += silver * bright * sheen * 1.12;
  return c;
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
  float turn = 0.62 + dot(n.xy, light) * 0.95 + h * 0.95 + 0.12 * at.y;
  float side = smoothstep(-0.7, 0.7, n.x + 0.5 * sin(at.x * 1.7 + uSeed));
  vec3 c = room(turn, side, blur);
  // A keen glint where the metal faces the lamp, and a dark seam where it turns away.
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float lamp = max(dot(r, normalize(vec3(light * 0.75, 0.9))), 0.0);
  c += vec3(1.0) * pow(lamp, mix(160.0, 14.0, uMetal.x)) * mix(0.7, 0.25, uMetal.x);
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
