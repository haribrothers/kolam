// Molten threads: the plane is curled over and over, and fine lines drawn across the curled plane
// come out as threads that wind round each other. Each thread has a heat of its own that runs
// along it, so some glow white and others are nearly out.
import { kolamRandom } from "../../lib/kolam-lines/kolam-lines";
import { fluidKit, fluidShader } from "./fluid-shader.engine";

const fragmentShader = `${fluidKit}
uniform vec4 uShape, uHeat, uPlace;
uniform vec4 uWhirls[21];
uniform float uFolds, uWide;
uniform vec2 uDrift;
// Whirls that wind the plane up round themselves, then folds that bend what is between them.
vec2 curled(vec2 q, float t, int sheet) {
  // The whirls repeat past the edges, so a drifting sheet never runs out of them.
  vec2 room = vec2(uWide * 3.4 + 2.6, 6.0);
  for (int i = 0; i < 7; i++) {
    vec4 whirl = uWhirls[sheet * 7 + i];
    vec2 d = mod(q - whirl.xy + 0.5 * room, room) - 0.5 * room;
    float near = dot(d, d) * whirl.z;
    if (near < 7.0) q += turned(whirl.w * exp(-near)) * d - d;
  }
  float f = 1.0;
  for (float i = 0.0; i < uFolds; i++) {
    float a = (0.16 + 0.5 * uShape.w) / f;
    q += a * vec2(sin(q.y * f * 2.1 + t * 0.31 + i * 2.1), cos(q.x * f * 1.9 - t * 0.27 + i * 1.3));
    q *= turned(0.7);
    f *= 1.6;
  }
  return q;
}
// One sheet of threads: the light of their cores, and the light round them.
vec3 sheet(vec2 q, float lines, float t, float salt, float width, float warmed, out float hue) {
  float along = q.x * lines;
  float steep = max(length(vec2(dFdx(along), dFdy(along))), 1e-5);
  float id = floor(along);
  float far = abs(fract(along) - 0.5) / steep / uPx;
  float own = hash(vec2(id, salt));
  float run = noise(vec2(q.y * (0.8 + 0.6 * own) + t * (0.25 + 0.3 * own) + own * 40.0, id * 3.7));
  float heat = smoothstep(0.42, 0.98, run * 0.72 + own * own * 0.5 + warmed * 0.6);
  // Where threads crowd together closer than a pixel, they melt into an even glow.
  float apart = smoothstep(0.5, 0.12, steep);
  float w = width * (0.45 + 0.9 * own) * (1.0 + 0.6 * warmed);
  // A line thinner than a pixel is drawn a pixel wide and fainter, so it never breaks into dots.
  float drawn = max(w, 0.8 / min(uPx, 1.0));
  float core = exp(-far * far / (drawn * drawn)) * heat * apart * min(1.0, w / drawn + 0.15);
  float halo = (w * 5.0 / (far + w * 5.0)) * heat * heat * mix(0.5, 1.0, apart);
  hue = own;
  return vec3(core, halo * halo, heat);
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
    float front = w.z * 0.55;
    flare += smoothstep(0.34 * w.w + 0.1, 0.0, abs(far - front * 0.5)) * smoothstep(0.0, 0.2, w.z) * exp(-w.z * 1.5);
    p += 0.05 * w.w * (at - w.xy) / max(far, 0.05) * exp(-pow((far - front) / 0.12, 2.0)) * exp(-w.z * 1.3);
  }
  flare = min(flare, 1.0);
  float hot = clamp(warmed + flare, 0.0, 1.4);
  vec2 q0 = (p - uDrift) * 3.4 / uShape.x;
  float width = 0.62 * uShape.y;
  vec3 light = vec3(0.0);
  float core = 0.0;
  float body = 0.0;
  for (float i = 0.0; i < 3.0; i++) {
    float near = 1.0 - i * 0.3;
    vec2 q = curled(q0 * (1.0 + 0.22 * i) * turned(i * 1.3), t * (1.0 - 0.2 * i) + i * 31.0, int(i));
    float own;
    vec3 s = sheet(q, 13.0 - i * 2.0, t, i * 17.0 + 1.0, width * near + 0.12, hot, own);
    vec3 hue = mix(uColors[1], uColors[0], smoothstep(0.05, 0.5, own + uHeat.z * 0.4));
    hue = mix(hue, uColors[2], smoothstep(0.75, 1.1, s.z * 0.8 + own * 0.25 + uHeat.z * 0.3));
    core += s.x * near;
    body += s.y * near;
    light += hue * s.y * near * (0.6 + uHeat.x * 2.4);
  }
  float smoke = clouds(q0 * 0.5 + fromSeed() + vec2(t * 0.04, -t * 0.03)) * clouds(q0 * 0.9 - t * 0.05);
  vec3 air = mix(uColors[1], uColors[0], smoothstep(0.1, 0.4, smoke + hot * 0.2));
  float haze = uHeat.y * (smoothstep(0.12, 0.5, smoke) * 0.42 + 0.05 + hot * 0.22);
  vec3 tip = mix(uColors[3], vec3(1.0), 0.8);
  if (uDark > 0.5) {
    light += air * haze + mix(uColors[3], vec3(1.0), 0.35) * core * 1.1 + tip * core * core * 2.2;
    light = 1.0 - exp(-light * 1.35);
    float a = max(light.r, max(light.g, light.b));
    finish(light / max(a, 1e-4), a);
  } else {
    float ink = 1.0 - exp(-body * (1.6 + 2.2 * uHeat.x));
    vec3 hue = light / max(max(light.r, max(light.g, light.b)), 1e-3);
    hue = mix(air, hue * hue * 0.35 + hue * 0.6, smoothstep(0.02, 0.3, ink));
    float a = 1.0 - (1.0 - ink) * (1.0 - haze * 0.8);
    // A white core would look like a gap on a light page, so it burns in its own colour instead.
    float burn = smoothstep(0.1, 0.9, core);
    finish(mix(hue, uColors[3] * 0.96, burn * 0.8), max(a, burn));
  }
}`;

const drifts = {
  none: [0, 0],
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

/** Where the 7 whirls of each of the 3 sheets are, how tight each is and how far it winds. */
const whirlsAt = (seed: number, swirl: number, wide: number, time: number) => {
  const random = kolamRandom(seed);
  const own = Array.from({ length: 7 }, () => [random(), random()] as const);
  return [0, 1, 2].flatMap((sheet) => {
    const t = time * (1 - 0.2 * sheet) + sheet * 31;
    return own.flatMap(([across, down], i) => {
      const reach = 0.35 + 0.5 * down;
      return [
        (((across + i * 0.618) % 1) - 0.5) * wide * 3.4 + 0.35 * Math.sin(t * 0.13 + i * 2.3),
        (down - 0.5) * 3.4 + 0.35 * Math.cos(t * 0.11 + i * 1.7),
        1 / reach ** 2,
        (i % 2 ? 1 : -1) * (1.2 + 5.5 * swirl),
      ];
    });
  });
};

/** Draws the molten look, or nothing without WebGL2. */
export const createMolten = (canvas: HTMLCanvasElement) =>
  fluidShader(canvas, fragmentShader, {
    more: ({ coreColor }) => [coreColor],
    fade: 1.6,
    trial: {
      uShape: [1, 1, 0.5, 0.5],
      uHeat: [0.5, 0.5, 0, 0],
      uWhirls: whirlsAt(108, 0.5, 1.8, 20),
      uFolds: 3,
      uWide: 1.8,
      uCount: 4,
    },
    uniforms: (look, { width, height }, { time }) => ({
      uShape: [look.scale, look.threadWidth, look.swirl, look.turbulence],
      uHeat: [look.glow, look.haze, { even: 0, hot: 1, cool: -1 }[look.warmth], 0],
      uPlace: [(look.angle * Math.PI) / 180, look.offsetX, look.offsetY, 0],
      uWhirls: whirlsAt(look.seed, look.swirl, width / height, time),
      uFolds: Math.round(look.detail),
      uWide: width / height,
      uDrift:
        look.drift === "around"
          ? [0.3 * Math.sin(time * 0.12), 0.3 * Math.cos(time * 0.12)]
          : drifts[look.drift].map((way) => way * time * 0.045),
    }),
  });
