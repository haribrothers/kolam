// Slanted slats in the dark, seen only where one soft light falls on them: each has a sharp, bright
// edge and fades across its width to where it tucks under the next.
import { type BackgroundScene, clamp } from "../../lib/background/background";
import { type WashMoment, washPainter } from "./colour-wash.engine";
import type { ColourWashLook } from "./styles";

// uRow: lean, width of a slat, lit edge, relief. uShape: recede, bend, mirror, turn to the hand.
// uLamp: place, size, softness. uShine: shine, sway, colour speed, how many slats.
const blinds = `
uniform vec4 uRow, uShape, uLamp, uShine;
vec2 slats(vec2 p) {
  p = spin(uRow.x) * (p - vec2(0.5 * wide(), 0.5));
  p.x += uShape.y * 0.5 * p.y * p.y;
  if (uShape.z > 0.5) p.x = -abs(p.x);
  // The row turns away to one side.
  p.x /= max(1.0 + uShape.x * 0.75 * p.x, 0.25);
  return p;
}
void main() {
  vec2 q = slats(at());
  vec2 lamp = slats(uLamp.xy);
  float w = uRow.y;
  float i = floor(q.x / w);
  float f = fract(q.x / w);
  float mid = (i + 0.5) * w;
  if (uRow.z > 0.5) f = 1.0 - f;
  float part = clamp(i / uShine.w + 0.5, 0.0, 1.0);
  float across = (mid - lamp.x) / (uLamp.z * 1.24);
  float k = max(1.0 - across * across, 0.0);
  float tall = uLamp.z * 0.92 * pow(k, 0.5);
  float e = tall > 1e-3 ? abs(q.y - lamp.y) / tall : 9.0;
  // A click's light passes from slat to slat, outside the lamp too.
  float passing = 0.0;
  for (int n = 0; n < 3; n++) if (uWaves[n].z > 0.0) {
    vec2 from = slats(uWaves[n].xy);
    float d = (abs(mid - from.x) - uWaves[n].z * 0.85) / 0.1;
    float ends = (q.y - from.y) / 0.5;
    passing += exp(-d * d) * exp(-uWaves[n].z * 0.8) * smoothstep(0.0, 0.12, uWaves[n].z) * exp(-ends * ends);
  }
  float body = smoothstep(1.0, 1.0 - (0.2 + 0.8 * uLamp.w), e) * smoothstep(0.0, 0.2, k);
  float light = body * (0.25 + 0.85 * k) + passing * 0.75;
  // Each slat leans a little by itself, turns to the hand, and swings into place as it opens.
  float turn = uShine.y * 0.45 * sin(uTime * 0.5 + i * 0.7 + uSeed) + uShape.w * 0.9 * uPen.z * exp(-across * across * 2.2) + 0.5 * passing;
  float open = clamp(uOpen * 1.7 - 0.7 * part, 0.0, 1.0);
  // A blade is as wide as its place, next to the next one, and narrows to a point at both ends.
  float blade = mix(pow(max(1.0 - e * e, 0.0), 0.6), 1.0, min(passing, 1.0));
  float face = clamp(1.0 + 0.4 * turn, 0.16, 1.12) * open * blade;
  float s = f / max(face, 1e-3);
  // Bright across most of it, then a soft shadow where it tucks under the next.
  float fade = pow(max(1.0 - pow(s, mix(3.6, 0.9, uRow.w)), 0.0), mix(0.7, 1.5, uRow.w));
  float px = 1.0 / (uResolution.y * w);
  float edge = smoothstep(0.0, 1.2 * px, f) * exp(-f / max(0.035, 1.6 * px));
  vec3 hue = ramp(abs(mod(0.5 + (part - 0.5) * 1.5 + (uTime - 20.0) * uShine.z * 0.06 + 1.0, 2.0) - 1.0));
  // Deeper in colour to the sides, almost white in the middle.
  float white = uShine.x * (1.7 * pow(k, 4.0) * body * pow(fade, 1.5) * (1.0 - 0.5 * min(e, 1.0)) + 0.9 * edge * (0.35 + 0.65 * k));
  float m = light * smoothstep(0.0, 1.2 * px, f) * (fade * (0.68 + 0.26 * k) + edge * 0.5);
  vec3 c = mix(hue * mix(0.6, 1.05, k), uColors[int(uCount)], clamp(white, 0.0, 0.93));
  c = max(mix(c, vec3(1), 0.0), 0.0);
  if (uDark > 0.5) { show(c * m, 1.0); o.a = 1.0; }
  else show(mix(hue, hue * 0.25, clamp(white, 0.0, 0.9)), 1.0 - exp(-2.3 * m));
}`;

/** Where the light wanders to by itself. */
const wander = (
  { settings: look, width, height }: BackgroundScene<ColourWashLook>,
  time: number,
) => {
  const wide = width / height;
  // Each seed starts somewhere else on the way.
  const at = time + (look.seed - 108) * 1.7;
  return look.idleLight === "wander"
    ? [wide * (0.5 + 0.12 * Math.sin(at * 0.31 - 6.2)), 0.5 + 0.05 * Math.sin(at * 0.43 + 1.1)]
    : [wide / 2, 0.5];
};

/** Draws the blinds style, or nothing without WebGL2. */
export const createBlinds = washPainter<WashMoment>(blinds, {
  own: ["grain"],
  start: (scene) => {
    const [x = 0.5, y = 0.5] = wander(scene, 20);
    return { x, y, near: 0 };
  },
  step(moment, scene, seconds, { time }) {
    const { settings: look, pointer } = scene;
    if ((look.followPointer && pointer.inside) || look.idleLight === "stay") return;
    const [x = 0, y = 0] = wander(scene, time);
    const ease = 1 - Math.exp(-seconds * 1.8);
    moment.x += (x - moment.x) * ease;
    moment.y += (y - moment.y) * ease;
  },
  uniforms(look, { x, y }, { width, height }) {
    const lean = (look.angle * Math.PI) / 180;
    const wide = width / height;
    const span = wide * Math.abs(Math.cos(lean)) + Math.abs(Math.sin(lean));
    const slat = Math.max(span / look.slats, look.minSlatWidth / height);
    return {
      uRow: [lean, slat, look.litEdge === "right" ? 1 : 0, look.relief],
      uShape: [look.recede, look.bend, look.mirror ? 1 : 0, look.slatTurn],
      uLamp: [
        clamp(x, -0.5, wide + 0.5),
        y,
        look.lightSize * (0.35 + 0.65 * Math.min(1, wide / 1.4)) * (0.7 + 0.3 * look.pointerSize),
        look.lightSoftness,
      ],
      uShine: [look.shine, look.sway, look.colorSpeed, span / slat],
    };
  },
});
