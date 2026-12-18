// Draws the dawn rays with WebGL2. The shader runs once per pixel and gives the light as a
// premultiplied colour, so the page shows through between the rays.
import {
  type BackgroundPainter,
  type BackgroundScene,
  shaderHead,
  shaderSurface,
  shaderUniforms,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { DawnRaysLook } from "./styles";

// In the shader, distances are in box heights from the top left corner, read from the right on
// right-to-left pages, and times are in seconds already scaled by the speed.
//
// uIntro: 0 to 1 while the light first rises. uSource: where it comes from. uAim: the fan's middle
// direction, 0 straight down. uEntry: how far the middle ray travels before it enters the box.
// uHalfSpread: half the fan, in radians. uColumn: 1 for a pillar, one column with a pool of light
// where it lands. uLift: how far the brightest light whitens, on dark pages. uPointer: where it is,
// and how much shadow it casts. uPulses: seconds since each click, below zero for none.
//
// Each cell of the fan holds one ray with its own place, width and strength, so a pixel looks at
// its own cell and two either side.
const fragmentShader = `${shaderHead}
uniform float uTime, uIntro, uAim, uEntry, uHalfSpread, uLength, uRayCount, uRayWidth, uSoftness,
  uColumn, uStrength, uGlow, uHaze, uFade, uSaturation, uColorCount, uLift, uSweep, uBreathing,
  uShimmer, uWaver;
uniform vec2 uSource, uGlowAt, uPool;
uniform vec3 uColors[3], uPointer;
uniform vec4 uPulses;
const float TAU = 6.28318530718;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x),
    mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float angleFrom(vec2 v, float aim) {
  vec2 dir = vec2(sin(aim), cos(aim));
  return -atan(dir.x * v.y - dir.y * v.x, dot(dir, v));
}
void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 q = gl_FragCoord.xy / uResolution;
  vec2 p = vec2(q.x * aspect, 1.0 - q.y);
  p.x = mix(p.x, aspect - p.x, uMirror);
  vec2 v = p - uSource;
  float dist = length(v);
  float into = max(dist - uEntry, 0.0);
  float bend = uWaver * (0.035 * sin(dist * 13.0 - uTime * 1.1 + p.x * 3.0)
    + 0.02 * sin(dist * 27.0 + uTime * 0.8 - p.x * 5.0));
  float ang = angleFrom(v, uAim + uSweep * 0.07 * sin(uTime * 0.13)) + bend;
  float across = ang / uHalfSpread;
  float edge = 1.0 - smoothstep(0.9 - 0.2 * uSoftness, 1.0 + 0.35 * uSoftness, abs(across));
  float s = (across * 0.5 + 0.5) * uRayCount;
  float cell = floor(s);
  float aa = max(fwidth(s), 1e-4);
  float rays = 0.0;
  vec3 tint = vec3(0.0);
  for (int k = -2; k <= 2; k++) {
    float i = cell + float(k);
    float h1 = hash(i + 1.7);
    float h2 = hash(i * 1.31 + 9.2);
    float h3 = hash(i * 2.17 + 4.4);
    float centre = i + 0.5 + (h1 - 0.5) * 0.55
      + uSweep * 1.3 * sin(uTime * (0.16 + 0.12 * h2) + h1 * TAU)
      + 0.12 * sin(uTime * (0.07 + 0.05 * h3) + h2 * TAU);
    float width = mix(0.16, 0.42, h2) * mix(1.0, 1.6, uColumn) * uRayWidth;
    float off = abs(s - centre);
    float ray = mix(1.0 - smoothstep(width - aa, width + aa, off),
        exp(-pow(off / (width * 1.15), 2.0) * 1.6), uSoftness)
      * mix(0.45, 1.0, h3) * (0.8 + 0.2 * sin(uTime * (0.21 + 0.1 * h1) + h3 * TAU));
    rays += ray;
    tint += uColors[int(mod(i, uColorCount))] * ray;
  }
  vec3 hue = rays > 1e-3 ? tint / rays : uColors[0];
  rays = min(rays, 1.25);
  float grain = noise(vec2(s * 2.5, dist * 32.0 - uTime * 1.4))
    * noise(vec2(s * 5.0 + 3.0, dist * 11.0 - uTime * 0.6));
  rays *= 1.0 + uShimmer * (grain * 2.2 - 0.6);
  float caustic = noise(vec2(p.x * 7.0 + uTime * 0.25, p.y * 5.0 - uTime * 0.18))
    + noise(vec2(p.x * 11.0 - uTime * 0.2, p.y * 9.0 + uTime * 0.15));
  rays *= 1.0 + uWaver * (caustic - 1.0) * 0.9;
  float carry = (1.0 - smoothstep(uLength * 0.3, uLength, into)) * exp(-uFade * 2.8 * into);
  float dust = noise(p * 3.0 + vec2(uTime * 0.05, -uTime * 0.03));
  float haze = uHaze * (0.55 + 0.45 * dust) * (0.55 * edge + 0.12) * carry;
  vec2 g = p - uGlowAt;
  float bloom = uGlow * exp(-dot(g, g) / mix(0.06, 0.22, uGlow));
  vec2 pool = (p - uPool) / vec2(0.42, 0.11);
  bloom += uColumn * uGlow * 1.2 * exp(-dot(pool, pool) * 1.4);
  float light = rays * edge * carry + haze * 0.7 + bloom * 0.8;
  light *= mix(1.0, 0.78 + 0.22 * sin(uTime * TAU / 7.0), uBreathing);
  vec2 vp = uPointer.xy - uSource;
  float dp = length(vp);
  if (uPointer.z > 0.0 && dp > 1e-3) {
    float apart = abs(angleFrom(v, 0.0) - angleFrom(vp, 0.0));
    apart = min(apart, TAU - apart);
    float behind = max(dist - dp, 0.0);
    float wide = 0.07 / dp;
    light *= 1.0 - 0.85 * uPointer.z
      * (1.0 - smoothstep(wide * 0.4, wide * 1.6 + 0.05 * behind / dp, apart))
      * smoothstep(dp - 0.01, dp + 0.05, dist) * exp(-behind * 1.1);
  }
  for (int k = 0; k < 4; k++) {
    float age = uPulses[k];
    if (age >= 0.0) light += exp(-pow((into - age * 0.8) / 0.14, 2.0))
      * (1.0 - smoothstep(0.0, 2.4, age)) * 0.7 * (0.35 + 0.65 * edge);
  }
  light *= uStrength * uIntro;
  hue = mix(uColors[0], hue, clamp(rays * edge * 1.5, 0.0, 1.0));
  hue = clamp(mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, uSaturation), 0.0, 1.0);
  hue = mix(hue, vec3(1.0), uLift * (0.3 + 0.7 * smoothstep(0.3, 1.2, light)));
  float alpha = 1.0 - exp(-light * 1.5);
  alpha = clamp(alpha + (hash2(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0);
  alpha = quietened(hue, alpha);
  outColor = vec4(hue * alpha, alpha);
}
`;

/** The longest the light takes to rise when the background first shows, in seconds. */
const introSeconds = 2.6;
/** Clicks closer together than this send no new ring, so the light never pulses quickly. */
const pulseGap = 0.45;
/** How long a ring lasts. */
const pulseSeconds = 2.4;
/** Where the motion rests in the still frame, and where it starts. */
const stillTime = 14;

/** Where each origin's light comes from, for a box `width` box heights wide. */
function shapeOf(origin: DawnRaysLook["origin"], width: number) {
  const middle = width / 2;
  switch (origin) {
    case "corner":
      return { source: [-0.12, -0.18], aim: Math.atan2(middle + 0.12, 0.68), glowAt: [0.02, 0] };
    case "side":
      // Far off to the side and above, so the shafts come in almost parallel.
      return { source: [-2.4, -1.1], aim: Math.atan2(middle + 2.4, 1.6), glowAt: [0, 0.15] };
    case "horizon":
      return { source: [middle, 1.25], aim: Math.PI, glowAt: [middle, 1.02] };
    case "pillar":
      return { source: [middle, -3.2], aim: 0, glowAt: [middle, -0.05] };
    default:
      return { source: [middle, -0.42], aim: 0, glowAt: [middle, -0.04] };
  }
}

/** How far a ray from `from` in direction `aim` travels before it enters the box, or 0 inside. */
function entryDistance(from: readonly number[], aim: number, width: number): number {
  let [near, far] = [0, Number.POSITIVE_INFINITY];
  for (const [at = 0, along, most] of [
    [from[0], Math.sin(aim), width],
    [from[1], Math.cos(aim), 1],
  ] as const) {
    if (Math.abs(along) < 1e-6) {
      if (at < 0 || at > most) return 0;
      continue;
    }
    const ends = [-at / along, (most - at) / along];
    near = Math.max(near, Math.min(...ends));
    far = Math.min(far, Math.max(...ends));
  }
  return near <= far ? near : 0;
}

/** The moment the light is at: how far it has moved, how long it has been rising, and its lean. */
interface Moment {
  time: number;
  age: number;
  lean: number;
  shift: number;
}

type Scene = BackgroundScene<DawnRaysLook>;

export function createDawnRays(
  canvas: HTMLCanvasElement,
): BackgroundPainter<DawnRaysLook> | undefined {
  const surface = shaderSurface(canvas, fragmentShader);
  if (!surface) return undefined;
  let moment: Moment = { time: stillTime, age: 0, lean: 0, shift: 0 };
  let shade = 0;
  /** Seconds since each click. */
  let pulses: number[] = [];

  /** The pointer in box heights, read from the right on right-to-left pages. */
  const pointerAt = ({ pointer, width, height, rtl }: Scene) =>
    [(rtl ? width - pointer.x : pointer.x) / height, pointer.y / height] as const;

  return {
    ownQuiet: true,
    colors: ({ color, color2, color3, colors }) =>
      [color, color2, color3].slice(0, Math.min(3, Math.max(1, colors))).map(tokenColor),
    advance(seconds, scene) {
      const { settings: look, pointer } = scene;
      const width = scene.width / scene.height;
      const { source, aim } = shapeOf(look.origin, width);
      const [fromX = 0, fromY = 0] = source;
      moment.time += seconds * look.speed * 0.6;
      moment.age += seconds;
      // The source eases towards the pointer, so it leans rather than jumps.
      let [lean, shift] = [0, 0];
      if (look.followPointer && pointer.inside) {
        const [x, y] = pointerAt(scene);
        const turn = Math.atan2(x - fromX, y - fromY) - aim;
        const away = Math.atan2(Math.sin(turn), Math.cos(turn));
        lean = Math.max(-0.6, Math.min(0.6, away)) * look.pointerPull * 0.6;
        if (fromY > -1) shift = (x - width / 2) * look.pointerPull * 0.25;
      }
      const ease = 1 - Math.exp(-seconds * 3);
      moment.lean += (lean - moment.lean) * ease;
      moment.shift += (shift - moment.shift) * ease;
      shade += ((pointer.inside ? 1 : 0) - shade) * (1 - Math.exp(-seconds * 4));
      pulses = pulses.map((age) => age + seconds).filter((age) => age < pulseSeconds);
    },
    draw(scene) {
      const { settings: look, palette, still } = scene;
      const width = scene.width / scene.height;
      const { source, aim: along, glowAt } = shapeOf(look.origin, width);
      const { time, age, lean, shift } = still
        ? { time: stillTime, age: introSeconds, lean: 0, shift: 0 }
        : moment;
      const from = [(source[0] ?? 0) + shift, source[1] ?? 0];
      const aim = along + (look.tilt * Math.PI) / 180 + lean;
      const rise = look.fadeIn ? Math.min(1, age / introSeconds) : 1;
      const ages = [0, 1, 2, 3].map((index) => (still ? -1 : (pulses[index] ?? -1)));
      surface.set({
        ...shaderUniforms(scene),
        uTime: time,
        uIntro: rise * rise * (3 - 2 * rise),
        uSource: from,
        uAim: aim,
        uEntry: entryDistance(from, aim, width),
        uHalfSpread: Math.max(0.01, (look.spread * Math.PI) / 360),
        uLength: look.length,
        uRayCount: look.rayCount,
        uRayWidth: look.rayWidth,
        uSoftness: look.softness,
        uColumn: look.origin === "pillar" ? 1 : 0,
        uPool: [width / 2, 0.9],
        uStrength: look.strength,
        uGlow: look.glow,
        uGlowAt: glowAt,
        uHaze: look.haze,
        uFade: look.fade,
        uSaturation: look.saturation,
        uColors: [0, 1, 2].flatMap((index) =>
          (palette.colors[index] ?? palette.colors[0] ?? [0, 0, 0]).map((channel) => channel / 255),
        ),
        uColorCount: palette.colors.length,
        uLift: palette.dark ? 0.3 : 0,
        uSweep: look.sweep,
        uBreathing: look.breathing ? 1 : 0,
        uShimmer: look.shimmer,
        uWaver: look.waver,
        uPointer: [...pointerAt(scene), look.pointerShadow && !still ? shade : 0],
        uPulses: ages,
      });
      surface.draw();
    },
    press(_x, _y, { settings }) {
      const latest = pulses.at(-1);
      if (settings.clickPulse && (latest === undefined || latest > pulseGap)) {
        pulses = [...pulses, 0].slice(-4);
      }
      return false;
    },
    save: () => ({ ...moment }),
    restore(saved) {
      moment = { ...moment, ...(saved as Partial<Moment>) };
    },
    release: () => surface.release(),
  };
}
