// Pools of colour that mix like light, or solid drops that stretch, merge and snap apart. Each has a
// way of its own to drift along, and is pushed off it by the pointer, the others and a click.
import { type BackgroundScene, clamp, scatter, smooth } from "../../lib/background/background";
import { type WashMoment, washPainter } from "./colour-wash.engine";
import type { ColourWashLook } from "./styles";

const most = 16;

/** How many there are: twice as many drops as pools. */
const manyOf = ({ count, blend }: ColourWashLook) =>
  Math.min(most, Math.round(count) * (blend === "gooey" ? 2 : 1));

// uDrops: place, size, colour. uPulls: what stretches it, a matrix that is the same both ways round.
const pools = `
uniform vec4 uDrops[${most + 1}], uGoo;
uniform vec3 uPulls[${most + 1}];
uniform int uMany;
uniform float uBlend;
void main() {
  vec2 p = at();
  if (uBlend < 0.5) {
    // Soft pools: each lets through what it doesn't colour.
    vec3 through = vec3(1), sum = vec3(0);
    float all = 0.0, left = 1.0;
    for (int i = 1; i <= uMany; i++) {
      vec4 one = uDrops[i];
      if (one.z <= 0.0) continue;
      vec2 d = p - one.xy;
      d += 0.16 * one.z * vec2(sin(d.y / one.z * 3.0 + uTime * 0.3 + float(i)), sin(d.x / one.z * 2.6 - uTime * 0.26 + float(i) * 2.0));
      float w = max(1.0 - dot(d, d) / (one.z * one.z), 0.0);
      w = w * w * 0.97;
      vec3 c = uColors[int(one.w)];
      through *= 1.0 - c * w;
      sum += c * w * w;
      all += w * w;
      left *= 1.0 - w;
    }
    if (uDark > 0.5) show(1.0 - through, 1.0);
    else show(sum / max(all, 1e-4), (1.0 - left) * 0.95);
    if (uDark > 0.5) o.a = 1.0;
    return;
  }
  float k = uGoo.x;
  float sum = 0.0, all = 0.0;
  vec3 c = vec3(0);
  for (int i = 0; i <= uMany; i++) {
    vec4 one = uDrops[i];
    if (one.z <= 0.0) continue;
    vec2 d = p - one.xy;
    vec3 pull = uPulls[i];
    d = vec2(dot(pull.xy, d), dot(pull.yz, d));
    float w = exp(-(length(d) - one.z) / k);
    sum += w;
    float share = w * sqrt(w);
    c += uColors[int(one.w)] * share;
    all += share;
  }
  float s = sum > 1e-20 ? -k * log(sum) : 1.0;
  float px = 0.8 / uResolution.y;
  float a = smoothstep(px, -px, s);
  if (uGoo.y > 0.5) {
    float half1 = 0.5 * uGoo.z * uPx / uResolution.y;
    a = smoothstep(half1 + px, half1 - px, abs(s + half1));
    if (uGoo.y > 1.5) for (float i = 1.0; i <= 8.0; i++) {
      if (i > uGoo.w) break;
      float gap = 0.02 * i + 0.006 * i * i;
      a = max(a, smoothstep(half1 + px, half1 - px, abs(s - gap)) * (1.0 - 0.8 * i / (uGoo.w + 1.0)));
    }
  }
  show(c / max(all, 1e-30), a);
}`;

interface Drop {
  /** How far it has been pushed off its way, and how fast that changes. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far it shakes, and which way. */
  shake: number;
  beat: number;
  /** How many others it holds on to. */
  holds: number;
  /** Where it was, to tell which way it goes. */
  wasX: number;
  wasY: number;
  goX: number;
  goY: number;
}

interface PoolsMoment extends WashMoment {
  drops: Drop[];
  time: number;
  open: number;
  pulse: number;
}

type Scene = BackgroundScene<ColourWashLook>;

const limits = ({ width, height }: Scene) => {
  const wide = width / height;
  return { wide, short: Math.min(1, wide) };
};

/** A drop's own size, in box heights. */
const sizeOf = (i: number, look: ColourWashLook, short: number, wide: number) =>
  look.blend === "soft"
    ? short * (0.44 + 0.2 * scatter(i, look.seed)) * look.size
    : // Very different sizes, and none more than a quarter of the box wide.
      Math.min(
        0.125 * wide,
        short * (0.035 + 0.125 * scatter(i * 0.618, look.seed) ** 1.5) * look.size,
      );

/** Where a drop's way has it at a time. */
const wayOf = (i: number, look: ColourWashLook, time: number, wide: number) => {
  const own = (salt: number) => scatter(i, look.seed + salt);
  const t = time * 0.16 * (0.7 + 0.6 * own(1)) + own(2) * 40;
  const count = manyOf(look);
  const golden = i * 2.39996 + own(9) * 0.8;
  // Spread evenly over the box, so the drops never crowd in one corner.
  const ring = Math.sqrt((i + 0.6) / count);
  const far = 0.25 + look.reach * 0.62;
  if (look.motion === "orbit") {
    const turn = golden + time * 0.14 * (1.25 - 0.6 * ring);
    return [
      wide * (0.5 + 0.5 * far * ring * Math.cos(turn)),
      0.5 + 0.5 * far * ring * Math.sin(turn) * 1.3,
    ];
  }
  if (look.motion === "rise") {
    const up = (((own(3) + i / count + time * 0.028 * (0.6 + 0.8 * own(4))) % 1) + 1) % 1;
    return [wide * (0.5 + far * (own(5) - 0.5) * 1.3 + 0.04 * Math.sin(t * 2)), 1.25 - up * 1.5];
  }
  const sway = look.blend === "soft" ? 0.16 : 0.12;
  return [
    wide * (0.5 + 0.56 * far * ring * Math.cos(golden) + sway * Math.sin(t * 1.7)),
    0.5 + 0.66 * far * ring * Math.sin(golden) + sway * 1.2 * Math.cos(t * 1.3 + i),
  ];
};

/** Places every drop: its way, what has pushed it, and the bud it opens from. */
const placed = (look: ColourWashLook, moment: PoolsMoment, scene: Scene) => {
  const { wide, short } = limits(scene);
  return Array.from({ length: manyOf(look) }, (_, i) => {
    const drop = moment.drops[i];
    const [x = 0, y = 0] = wayOf(i, look, moment.time, wide);
    // They leave the middle one after another.
    const out = smooth(moment.open * 1.6 - (i / most) * 0.6);
    const size = sizeOf(i, look, short, wide);
    const grown = look.blend === "soft" ? out : 0.35 + 0.65 * out;
    return {
      x: wide / 2 + (x - wide / 2) * out + (drop?.x ?? 0),
      y: 0.5 + (y - 0.5) * out + (drop?.y ?? 0),
      size: size * grown * (moment.open > 0 ? 1 : 0),
    };
  });
};

/** Draws the pools style, or nothing without WebGL2. */
export const createPools = washPainter<PoolsMoment>(pools, {
  start: ({ settings, still }) => ({
    x: 0.5,
    y: 0.5,
    near: 0,
    time: 20,
    open: still || !settings.entrance ? 1 : 0.02,
    pulse: 0,
    drops: Array.from({ length: most }, () => ({
      ...{ x: 0, y: 0, vx: 0, vy: 0, shake: 0, beat: 0, holds: -1 },
      ...{ wasX: -1, wasY: -1, goX: 0, goY: 0 },
    })),
  }),
  step(moment, scene, seconds) {
    if (seconds <= 0) return;
    const { settings: look } = scene;
    const { short } = limits(scene);
    const gooey = look.blend === "gooey";
    moment.time += seconds * look.speed;
    moment.open = Math.min(1, moment.open + seconds / 2.4);
    moment.pulse *= Math.exp(-seconds * 2.6);
    const now = placed(look, moment, scene);
    const hand = 0.07 * short * look.pointerSize * moment.near;
    const hold = 0.05 * look.stickiness + 0.004;
    const part = Math.min(seconds, 0.033);
    for (const [i, one] of now.entries()) {
      const drop = moment.drops[i];
      if (!drop) continue;
      let [fx, fy] = [-drop.x * 5, -drop.y * 5];
      const [dx, dy] = [one.x - moment.x, one.y - moment.y];
      const far = Math.max(1e-3, Math.hypot(dx, dy));
      if (gooey) {
        // It gives way to the hand's drop but not all the way, so the two still meet.
        const room = (one.size + hand) * 1.06;
        const push = moment.near * look.pointerPull * clamp((room - far) / (one.size + 0.02), 0, 1);
        fx += (dx / far) * push * 5.5;
        fy += (dy / far) * push * 5.5;
      } else {
        const push =
          moment.near * look.pointerPull * Math.exp(-((far / (0.5 * look.pointerSize)) ** 2));
        fx += (dx / far) * push * 1.5;
        fy += (dy / far) * push * 1.5;
      }
      drop.vx = (drop.vx + fx * part) * Math.exp(-part * 2.6);
      drop.vy = (drop.vy + fy * part) * Math.exp(-part * 2.6);
      drop.x += drop.vx * part;
      drop.y += drop.vy * part;
      if (!gooey) continue;
      // Letting go of another sets it shaking.
      const holds = now.filter(
        (other, j) =>
          j !== i && Math.hypot(one.x - other.x, one.y - other.y) < one.size + other.size + hold,
      ).length;
      if (drop.holds >= 0 && holds !== drop.holds) {
        drop.shake = Math.min(1, drop.shake + (holds < drop.holds ? 0.9 : 0.45));
        drop.beat = 0;
      }
      drop.holds = holds;
      drop.beat += seconds;
      drop.shake *= Math.exp(-seconds * 2.4);
      // Which way it goes, smoothed, for its stretch.
      const ease = 1 - Math.exp(-seconds * 7);
      if (drop.wasX >= 0) {
        drop.goX += ((one.x - drop.wasX) / seconds - drop.goX) * ease;
        drop.goY += ((one.y - drop.wasY) / seconds - drop.goY) * ease;
      }
      [drop.wasX, drop.wasY] = [one.x, one.y];
    }
  },
  splash(moment, x, y, scene) {
    const { settings: look } = scene;
    moment.pulse = 1;
    for (const [i, one] of placed(look, moment, scene).entries()) {
      const drop = moment.drops[i];
      if (!drop) continue;
      const [dx, dy] = [one.x - x, one.y - y];
      const far = Math.max(0.02, Math.hypot(dx, dy));
      const kick = (look.blend === "gooey" ? 1.5 : 1.1) * Math.exp(-far * 1.7);
      drop.vx += (dx / far) * kick;
      drop.vy += (dy / far) * kick;
      drop.shake = 1;
      drop.beat = 0;
    }
  },
  uniforms(look, moment, scene) {
    const { short } = limits(scene);
    const gooey = look.blend === "gooey";
    const colors = scene.palette.colors.length - 1;
    const now = placed(look, moment, scene);
    const held = gooey && !scene.still ? 0.07 * short * look.pointerSize * moment.near : 0;
    const drops = [[moment.x, moment.y, held * (1 + 0.45 * moment.pulse), colors]];
    const pulls = [[1, 0, 1]];
    for (let i = 0; i < most; i++) {
      const one = now[i];
      const drop = moment.drops[i];
      drops.push(one ? [one.x, one.y, one.size, i % colors] : [0, 0, 0, 0]);
      const shake = 0.5 * (drop?.shake ?? 0) * look.wobble * Math.cos((drop?.beat ?? 0) * 13);
      const [goX, goY] = [drop?.goX ?? 0, drop?.goY ?? 0];
      const speed = Math.hypot(goX, goY);
      const far = Math.min(1.1, speed * 4.5 * look.stretch) + shake * 0.6;
      const own = scatter(i, 3) * Math.PI;
      const [wayX, wayY, pull] =
        speed > 1e-3
          ? [goX / speed, goY / speed, far]
          : [Math.cos(own), Math.sin(own), far + 0.12 * look.stretch];
      // Longer the way it goes and thinner across, so it keeps its size.
      const across = 1 + 0.6 * pull;
      const along = 1 / (1 + pull) - across;
      pulls.push([across + along * wayX * wayX, along * wayX * wayY, across + along * wayY * wayY]);
    }
    return {
      uBlend: gooey ? 1 : 0,
      uMany: now.length,
      uDrops: drops.flat(),
      uPulls: pulls.flat(),
      uGoo: [
        0.004 + 0.03 * look.stickiness * short,
        ["none", "line", "rings"].indexOf(look.outline),
        look.lineWidth,
        look.ringCount,
      ],
    };
  },
});
