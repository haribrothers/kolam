// Molten threads: strands that run round large circles, three to a circle, so what shows in the
// box is a few long curves in the dark. The three part and meet again as they go round, and where
// they meet, and at a place of its own on each strand, the thread is white-hot.
import { kolamRandom } from "../../lib/kolam-lines/kolam-lines";
import { fluidKit, fluidShader } from "./fluid-shader.engine";

/** The most circles at once. */
const ringCount = 16;

const fragmentShader = `${fluidKit}
uniform vec4 uShape, uHeat, uPlace;
uniform vec4 uRings[${ringCount}];
uniform float uRingCount;
vec2 toward(float a) { return vec2(cos(a), sin(a)); }
// A hot place of a given length where a circle passes an angle, and only on that side.
float glint(vec2 way, float r, float a, float size) {
  vec2 spot = toward(a);
  float s = dot(way, spot) * r / size;
  return step(0.0, dot(way, vec2(-spot.y, spot.x))) / (1.0 + s * s * s * s);
}
void main() {
  vec2 at = place();
  float wide = uResolution.x / uResolution.y;
  vec2 p = (at - vec2(0.5 * wide, 0.5)) * turned(uPlace.x) - uPlace.yz;
  float t = uTime;
  float warmed = trail(at);
  float flare = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWaves[i];
    if (w.z <= 0.0) break;
    float far = distance(at, w.xy);
    flare += smoothstep(0.42 * w.w, 0.05, far) * smoothstep(0.0, 0.15, w.z) * exp(-w.z * 1.3);
    p += 0.035 * w.w * (at - w.xy) / max(far, 0.05) * exp(-pow((far - w.z * 0.45) / 0.14, 2.0)) * exp(-w.z * 1.2);
  }
  float hot = clamp(warmed + flare, 0.0, 1.4);
  vec2 q = p / uShape.x;
  float bend = 0.02 + 0.13 * uShape.w;
  q += bend * vec2(sin(q.y * 2.3 + t * 0.13 + uSeed), cos(q.x * 1.9 - t * 0.11));
  q += bend * 0.35 * vec2(sin(q.y * 5.1 - t * 0.17), cos(q.x * 4.3 + t * 0.15 + uSeed));
  // Page pixels to one unit of the circles.
  float px = uShape.x * uResolution.y / uPx;
  float least = 0.75 / min(uPx, 1.0);
  vec3 light = vec3(0.0);
  float line = 0.0;
  float white = 0.0;
  float gap = 0.035 + 0.07 * uShape.z;
  for (int i = 0; i < ${ringCount}; i++) {
    if (float(i) >= uRingCount) break;
    vec4 ring = uRings[i];
    vec2 d = q - ring.xy;
    float r = length(d);
    float off = r - ring.z;
    if (abs(off) > gap * 2.6 + 30.0 / px) continue;
    vec2 way = d / max(r, 1e-4);
    for (float j = -1.0; j < 2.0; j++) {
      float own = hash(vec2(ring.w * 7.0, j + 3.0));
      vec2 meet = toward(ring.w + 1.5708 + t * 0.021);
      float across = dot(way, meet);
      float far = abs(off - j * gap * across * (1.2 + own) - 0.4 * gap * own * dot(way, meet.yx)) * px;
      // Long sparks, short ones and points, which slide round each at a pace of its own, and the
      // place where the three strands meet.
      float go = t * (0.02 + 0.03 * own) * (own > 0.5 ? 1.0 : -1.0);
      float spark = glint(way, r, ring.w + own * 5.0 + go, 0.05 + 0.07 * own);
      spark = max(spark, 0.85 * glint(way, r, ring.w + own * 17.0 - go * 0.8, 0.03 + 0.03 * own));
      spark = max(spark, 0.7 * glint(way, r, ring.w + own * 29.0 + go * 0.6, 0.06));
      float point = glint(way, r, ring.w + own * 41.0 - go * 1.3, 3.2 / px);
      float knot = glint(way, r, ring.w + 1.5708 + t * 0.021, 0.07);
      // The pointer's warmth gathers in beads along the thread rather than lighting all of it.
      float bead = 0.5 + 0.5 * sin(across * r * 24.0 + own * 40.0 + t * 0.3);
      float breath = 0.75 + 0.25 * sin(t * 0.5 + own * 20.0);
      float heat = max(spark * breath, knot * 0.9) * (1.0 + hot * 1.3) + hot * (0.12 + 0.75 * bead * bead * bead) + flare * 0.5;
      // A point's light is round, so it counts for the thread only right beside it.
      heat += point * exp(-far * far / 9.0) * (1.0 + hot);
      heat = min(heat * (1.0 + 0.25 * uHeat.z), 2.2);
      float dim = 0.12 + 0.3 * smoothstep(-0.3, 1.0, dot(way, toward(ring.w * 3.0 + own * 6.0)));
      float w = uShape.y * (0.5 + 0.35 * own + 1.1 * min(heat, 1.3));
      // A line thinner than a pixel is drawn a pixel wide and fainter, so it never breaks up.
      float drawn = max(w, least);
      float core = exp(-far * far / (drawn * drawn)) * min(1.0, w / drawn + 0.1);
      float halo = heat * heat * exp(-far / (2.0 + 5.0 * uShape.y * min(heat, 1.4)));
      vec3 hue = mix(uColors[1], uColors[0], smoothstep(0.2, 0.8, own + uHeat.z * 0.4));
      hue = mix(hue, uColors[2], smoothstep(0.25, 0.8, heat + uHeat.z * 0.2));
      light += hue * core * (dim + heat) + mix(hue, uColors[3], 0.75) * halo * uHeat.x * 0.75;
      white += core * smoothstep(0.35, 1.0, heat) * min(heat, 1.6);
      line += core * (0.15 + dim * 1.2 + heat) + halo * uHeat.x * 0.12;
    }
  }
  vec2 drifting = p * 1.6 + fromSeed() + vec2(t * 0.02, -t * 0.015);
  float smoke = noise(drifting) * (0.5 + 0.5 * noise(drifting * 2.1));
  vec3 air = mix(uColors[1], uColors[0], smoothstep(0.2, 0.8, smoke));
  float haze = uHeat.y * (smoke * 0.17 + hot * 0.06);
  if (uDark > 0.5) {
    light += air * haze + mix(uColors[3], vec3(1.0), 0.6) * white * 2.6;
    light = 1.0 - exp(-light * 1.5);
    float a = max(light.r, max(light.g, light.b));
    finish(light / max(a, 1e-4), a);
  } else {
    // On a light page the same threads are drawn in deep ink, and burn in their own colour.
    float ink = 1.0 - exp(-line * 2.2);
    vec3 hue = light / max(max(light.r, max(light.g, light.b)), 1e-3);
    vec3 deep = mix(uColors[1] * 0.35, hue * hue * 0.8, smoothstep(0.0, 0.5, line) * smoothstep(0.9, 0.2, ink));
    deep = mix(deep, uColors[3] * 0.95, 0.9 * smoothstep(0.3, 1.1, white));
    float a = 1.0 - (1.0 - ink) * (1.0 - haze * 0.7);
    finish(mix(air, deep, ink / max(a, 1e-3)), a);
  }
}`;

const drifts = {
  none: [0, 0],
  around: [0, 0],
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

/** The circles at a moment: place, radius and a turn of its own for each. */
const ringsAt = (
  {
    seed,
    detail,
    scale,
    swirl,
    drift,
  }: { [key in "seed" | "detail" | "scale" | "swirl"]: number } & {
    drift: keyof typeof drifts;
  },
  wide: number,
  time: number,
) => {
  const random = kolamRandom(seed + 11);
  const count = Math.min(ringCount, Math.round(1.5 + detail + (detail / 4.6) ** 4));
  // They come back on the far side once the whole circle is out of sight.
  const room = [wide / scale + 2.2, 1 / scale + 2.2] as const;
  const wrap = (at: number, whole: number) =>
    ((((at + whole / 2) % whole) + whole) % whole) - whole / 2;
  const [x = 0, y = 0] = drifts[drift];
  const round = drift === "around" ? 0.12 : 0;
  const rings = Array.from({ length: count }, (_, i) => {
    const [across, down, size, turn] = [random(), random(), random(), random()];
    // Each starts where it crosses the box, the crossings spread evenly from side to side.
    const radius = (0.55 + 0.75 * size) * (1.35 - 0.7 * swirl);
    const from = (turn + i * 0.37) * Math.PI * 2;
    return [
      wrap(
        (((i + 0.2 + 0.6 * across) / count - 0.5) * wide) / scale +
          radius * Math.cos(from) +
          x * time * 0.02,
        room[0],
      ) +
        round * Math.sin(time * 0.07 + i),
      wrap((down - 0.5) / scale + radius * Math.sin(from) + y * time * 0.02, room[1]) +
        round * Math.cos(time * 0.06 + i * 2),
      radius,
      turn * Math.PI * 2,
    ];
  });
  return {
    uRings: Array.from({ length: ringCount }, (_, i) => rings[i] ?? [0, 0, 0, 0]).flat(),
    uRingCount: count,
  };
};

/** Draws the molten look, or nothing without WebGL2. */
export const createMolten = (canvas: HTMLCanvasElement) =>
  fluidShader(canvas, fragmentShader, {
    more: ({ coreColor }) => [coreColor],
    fade: 1.6,
    trial: {
      uShape: [1, 1, 0.5, 0.5],
      uHeat: [0.5, 0.5, 0, 0],
      uCount: 4,
      ...ringsAt({ seed: 108, detail: 3, scale: 1, swirl: 0.5, drift: "none" }, 1.8, 20),
    },
    uniforms: (look, { width, height }, { time }) => ({
      uShape: [look.scale, look.threadWidth, look.swirl, look.turbulence],
      uHeat: [look.glow, look.haze, { even: 0, hot: 1, cool: -1 }[look.warmth], 0],
      uPlace: [(look.angle * Math.PI) / 180, look.offsetX, look.offsetY, 0],
      ...ringsAt(look, width / height, time),
    }),
  });
