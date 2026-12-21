// The image as a pool. Each swell is a drop of clear water that pushes the picture out of its way,
// so the picture folds into thin bands round it as marbled paper does, then closes again.
import { ripplePainter } from "./image-ripple.engine";

/** The most drops at once. */
const most = 12;

// uDrops: each drop's middle, how far it is open and how far it turns, in px and radians, newest
// first. uShape: how far round a drop the picture moves, as a share of its size, the shine and how
// much colour the water has.
const fragment = `
uniform vec4 uDrops[${most}];
uniform float uCount;
uniform vec3 uShape;
void main() {
  vec2 p = here();
  vec2 q = p;
  float water = 0.0, shine = 0.0, edge = 0.0;
  for (int i = 0; i < ${most}; i++) {
    // Only the drops there are; the rest of the list is empty.
    if (float(i) >= uCount) break;
    vec4 d = uDrops[i];
    if (d.z <= 0.5) continue;
    vec2 a = q - d.xy;
    float far = length(a), r = d.z;
    if (far < r) { water = 1.0; edge = max(edge, exp((far - r) / 1.2)); break; }
    float reach = exp(-pow((far - r) / (uShape.x * r), 2.0));
    // It turns most next to the drop, so the bands it leaves curl.
    float turn = d.w * reach;
    a = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * a;
    float from = sqrt(max(far * far - r * r * reach, 0.0));
    q = d.xy + a / far * from;
    // The thinner a band is pressed, the more it shines.
    float press = 1.0 - from / far;
    shine = max(shine, pow(press, 3.0) * (0.55 + 0.45 * dot(a / far, vec2(-0.6, -0.8))));
    edge = max(edge, exp(-(far - r) / 1.5) * 0.8);
  }
  vec4 c = bent(p, (p - q));
  c.rgb = mix(c.rgb, c.rgb * 0.7 + uTint * 0.3 * c.a, water * uShape.z);
  c.rgb = 1.0 - (1.0 - c.rgb) * (1.0 - uGlint * clamp(uShape.y * (shine + edge * 0.6), 0.0, 1.0) * c.a);
  o = c * max(water, smoothstep(0.08, 0.6, length(p - q)));
}`;

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How far it opens, in px, how far it turns, its age and the seconds it lasts. */
  size: number;
  spin: number;
  age: number;
  life: number;
}

interface Pool {
  drops: Drop[];
  last: [number, number] | undefined;
  /** Seconds since the last swell, and until it may move by itself. */
  since: number;
  quiet: number;
  /** Whether it has come in, with one swell in the middle. */
  opened: boolean;
}

/** How far a drop is open, 0 to 1: it opens fast, holds, and closes softly. */
const open = ({ age, life }: Drop) => {
  const t = Math.max(0, age) / life;
  if (t >= 1) return 0;
  const end = Math.min(1, Math.max(0, (t - 0.32) / 0.68));
  return (1 - Math.exp(-t * 9)) * (1 - end * end * (3 - 2 * end));
};

/** Draws the pool, or nothing without WebGL2. */
export const createRipple = ripplePainter<Pool>({
  fragment,
  start: (look) => ({ drops: [], last: undefined, since: 9, quiet: 1, opened: !look.entrance }),
  advance(pool, { look, x, y, on, speed, seconds, width, height }) {
    pool.since += seconds;
    pool.quiet -= seconds;
    for (const drop of pool.drops) {
      drop.age += seconds;
      const keep = Math.exp(-Math.max(0, drop.age) * 3);
      drop.x += drop.vx * seconds * keep;
      drop.y += drop.vy * seconds * keep;
    }
    pool.drops = pool.drops.filter((drop) => drop.age < drop.life);
    const life = 1.1 / look.recovery;
    // A swell that needs room only comes when the oldest have closed, so none is cut short.
    const swell = (
      sx: number,
      sy: number,
      size: number,
      rings: number,
      push: number[] = [0, 0],
    ) => {
      if (pool.drops.length + rings > most) return;
      const turn = (pool.drops.length % 2 ? 1 : -1) * look.swirl * 1.2;
      for (let ring = 0; ring < rings; ring++)
        pool.drops.unshift({
          x: sx,
          y: sy,
          vx: push[0] ?? 0,
          vy: push[1] ?? 0,
          size: (size * (rings - ring * 0.72)) / rings,
          spin: turn * (ring % 2 ? -0.6 : 1),
          age: -ring * 0.07,
          life: life + ring * 0.07,
        });
      pool.since = 0;
    };
    const size =
      Math.min(look.brushSize * 0.5 * look.spread, Math.min(width, height) / 6) * look.strength;
    if (!pool.opened) {
      pool.opened = true;
      swell(width / 2, height / 2, size * 1.2, look.rings + 1);
    }
    if (on) {
      const [lx, ly] = pool.last ?? [x, y];
      const moved = Math.hypot(x - lx, y - ly);
      if (!pool.last || moved > look.trailGap) {
        const fast = Math.min(1, speed / 900);
        const way = moved > 0 ? [(x - lx) / moved, (y - ly) / moved] : [0, 0];
        swell(
          x,
          y,
          size * (0.6 + 0.4 * fast),
          look.rings,
          way.map((one) => one * 120 * fast),
        );
        pool.last = [x, y];
      }
    } else pool.last = undefined;
    // Left alone, a small one swells now and then somewhere on it.
    if (look.idle > 0 && pool.since > 1.6 / look.idle && pool.quiet < 0) {
      const seed = Math.sin(pool.drops.length * 91.7 + pool.since * 13.3) * 43758.5;
      const [u, v] = [seed - Math.floor(seed), (seed * 7.1) % 1];
      swell(
        width * (0.2 + 0.6 * u),
        height * (0.2 + 0.6 * Math.abs(v)),
        size * 0.45 * (0.4 + look.idle),
        1,
      );
    }
  },
  press(pool, { look, x, y, width, height }, strong) {
    const size =
      Math.min(look.brushSize * 0.5 * look.spread, Math.min(width, height) / 6) * look.strength;
    const rings = Math.min(4, look.rings + (strong ? 1 : 0));
    const room = most - pool.drops.length;
    // A click always has room: the oldest drops make way, closing as they go.
    if (room < rings) pool.drops = pool.drops.slice(0, most - rings);
    const big = size * (strong ? look.clickStrength : 1);
    const turn = look.swirl * 1.2;
    for (let ring = 0; ring < rings; ring++)
      pool.drops.unshift({
        x,
        y,
        vx: 0,
        vy: 0,
        size: (big * (rings - ring * 0.72)) / rings,
        spin: turn * (ring % 2 ? -0.6 : 1),
        age: -ring * 0.08,
        life: 1.1 / look.recovery + 0.3 + ring * 0.08,
      });
    pool.since = 0;
  },
  values: (pool, { look }) => ({
    uDrops: Array.from({ length: most }, (_, i) => {
      const drop = pool.drops[i];
      if (!drop) return [0, 0, 0, 0];
      const share = open(drop);
      return [drop.x, drop.y, drop.size * share, drop.spin * share];
    }).flat(),
    uCount: pool.drops.length,
    uShape: [0.5, look.glint, look.tintAmount],
    // The folds are smooth marbled paper: a light fringe on them, not a split.
    uFringe: look.fringe / 3,
  }),
  busy: (pool) => pool.drops.length > 0,
  // Every pixel walks back through each drop, so the pool is drawn at fewer pixels, but not so few
  // that its thin bands break into dots.
  detail: (look) => (look.quality === "low" ? 0.5 : look.quality === "high" ? 1 : 0.75),
  bounds(pool) {
    let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
    for (const drop of pool.drops) {
      const reach = drop.size * 2.7 + 8;
      left = Math.min(left, drop.x - reach);
      top = Math.min(top, drop.y - reach);
      right = Math.max(right, drop.x + reach);
      bottom = Math.max(bottom, drop.y + reach);
    }
    return [left, top, right, bottom];
  },
});
