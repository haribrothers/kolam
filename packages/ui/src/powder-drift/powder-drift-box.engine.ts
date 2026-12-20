// A box of large, shaded balls. They fall, collide and pile up in a box with depth, so they lie in
// front of and behind each other; each is drawn as a lit sphere on the graphics card. The pointer
// carries a ball of light that shoves them, a ball can be picked up and thrown, a click pushes.
import { scatter, shaderProgram } from "../../lib/background/background";
import { type LightFrame, lightFragment, lightKit } from "../../lib/light-pass/light-pass";
import { numberSheet } from "../../lib/spring-net/spring-net";
import { type LitLook, litPainter } from "./powder-drift-light.engine";
import type { PowderDriftLook } from "./styles";

/** The most balls, whatever the count asks for, and how full of balls the box may be. */
const mostBalls = 300;
const fullest = 0.5;
/** One step of the simulation, and the smaller steps it takes for contacts. */
const step = 1 / 60;
const inner = 2;
/** How far the eye stands in front of the box, in box heights. */
const eye = 2.6;
/** Texels kept for each ball, and balls in a row of the texture. */
const texels = 6;
const row = 64;
/** The nearest balls each one is shaded by. */
const shading = 4;

const finishes = ["satin", "matte", "gloss", "frosted", "metal"];

// Each ball is a square turned to face the eye; a shadow on the floor is the same square flattened
// under it, and the ball of light the pointer carries is a larger one.
const place = `${lightKit}
uniform highp sampler2D uBalls;
uniform vec4 uView;
uniform vec3 uLamp;
out vec2 vQ;
flat out vec4 vMore, vNear[${shading}];
flat out vec3 vToLamp;
void main() {
  int piece = gl_VertexID / 6;
  ivec2 c = ivec2(piece % ${row} * ${texels}, piece / ${row});
  vec4 a = texelFetch(uBalls, c, 0), b = texelFetch(uBalls, c + ivec2(1, 0), 0);
  for (int i = 0; i < ${shading}; i++) vNear[i] = texelFetch(uBalls, c + ivec2(2 + i, 0), 0);
  vec3 at = b.w == 2.0 ? vec3(a.x, 1.0, a.z) : a.xyz;
  float s = uView.z / (uView.z + at.z);
  vec2 middle = uView.xy + (at.xy - uView.xy) * s;
  float grow = b.w == 1.0 ? 3.2 : b.w == 2.0 ? 1.7 : 1.06;
  int k = abs(gl_VertexID % 6 - 2);
  vQ = (vec2(k % 2, k / 2) * 2.0 - 1.0) * grow;
  vec2 p = middle + vQ * a.w * s * (b.w == 2.0 ? vec2(1.0, 0.3) : vec2(1.0));
  gl_Position = vec4(p.x / uView.w * 2.0 - 1.0, 1.0 - p.y * 2.0, 0, 1);
  vMore = b;
  vToLamp = uLamp - a.xyz;
}`;

// A ball is shaded as a sphere: a lit top, a dark underside, a shine that suits its finish, and a
// soft dark where it touches its neighbours or the floor. Metal shows a simple room: a bright window
// above, a dark floor. On a light ground the balls are paint, so their dark side stays coloured.
const shade = `${lightFragment}
in vec2 vQ;
flat in vec4 vMore, vNear[${shading}];
flat in vec3 vToLamp;
uniform vec4 uLook;
uniform vec3 uKey, uLampColor;
vec3 sky(vec3 r) {
  float up = -r.y;
  vec3 c = mix(vec3(0.05), vec3(0.55), smoothstep(-0.35, 0.25, up));
  c += smoothstep(0.55, 0.9, up) * smoothstep(0.7, 0.2, abs(r.x)) * 1.4;
  return c + exp(-pow((up + 0.05) * 9.0, 2.0)) * 0.6;
}
void main() {
  float d = length(vQ), px = fwidth(vQ.x), kind = vMore.w;
  if (kind == 1.0) {
    float glow = exp(-d * d * 1.6) * 0.55 + smoothstep(0.42, 0.18, d);
    vec3 c = mix(uLampColor, vec3(1), smoothstep(0.42, 0.0, d)) * glow * vMore.y;
    float a = min(1.0, glow * vMore.y);
    o = uDark > 0.5 ? vec4(c, a * 0.6) : vec4(uLampColor * a * 0.7, a * 0.7);
    return;
  }
  if (kind == 2.0) {
    float a = exp(-d * d * 2.6) * vMore.z * uLook.y * 0.45;
    o = vec4(0, 0, 0, a);
    return;
  }
  float edge = smoothstep(1.0, 1.0 - 1.5 * px, d);
  if (edge <= 0.0) discard;
  vec3 n = vec3(vQ, -sqrt(max(0.0, 1.0 - d * d)));
  vec3 v = vec3(0, 0, -1), l = normalize(vec3(-0.5, -0.85, -0.6));
  vec3 base = ramp(vMore.x);
  float diffuse = max(dot(n, l), 0.0), wrap = (dot(n, l) + 0.4) / 1.4;
  float near = 0.0;
  for (int i = 0; i < ${shading}; i++) near += vNear[i].w * pow(max(dot(n, vNear[i].xyz), 0.0), 2.0);
  near += vMore.z * pow(max(n.y, 0.0), 2.0);
  float hide = 1.0 - uLook.y * 0.8 * min(near, 1.0);
  float under = mix(1.0, 0.35 + 0.65 * smoothstep(0.9, -0.4, n.y), uLook.y);
  float nh = max(dot(n, normalize(l + v)), 0.0), rim = pow(1.0 - max(-n.z, 0.0), 3.0);
  vec3 key = uKey * uLook.z;
  int finish = int(uLook.x);
  vec3 c;
  float a = 1.0;
  if (finish == 1) c = base * (0.1 + 0.95 * diffuse) + key * pow(nh, 6.0) * 0.05;
  else if (finish == 2) c = base * (0.06 + 0.85 * diffuse) + key * (pow(nh, 260.0) * 2.4 + pow(nh, 30.0) * 0.2) + rim * 0.35 * key;
  else if (finish == 3) {
    c = base * (0.3 + 0.55 * wrap) + mix(base, vec3(1), 0.5) * rim * 1.1 + key * pow(nh, 12.0) * 0.3;
    a = 0.8 + 0.2 * rim;
  } else if (finish == 4) c = base * sky(reflect(v, n)) * 1.5 + key * pow(nh, 90.0) * 1.6;
  else c = base * (0.14 + 0.88 * wrap) + key * pow(nh, 34.0) * 0.5 + base * rim * 0.25;
  c *= hide * under;
  if (uDark < 0.5) c = mix(c, base * (0.55 + 0.45 * wrap), 0.35);
  vec3 toLamp = normalize(vToLamp);
  float lit = vMore.y;
  c += uLampColor * lit * (max(dot(n, toLamp), 0.0) * base * 1.1 + pow(max(dot(n, normalize(toLamp + v)), 0.0), 50.0));
  a *= edge;
  o = vec4(c * a, a);
}`;

/** Everything about the balls, kept as plain lists so a download carries on from a copy. */
interface Box {
  key: string;
  x: number[];
  y: number[];
  z: number[];
  vx: number[];
  vy: number[];
  vz: number[];
  r: number[];
  /** Whether each has come into the box, so the lid holds it. */
  inside: number[];
  held: number;
  /** Clicks already answered, by their place. */
  pushed: string[];
  hand: number[];
  shake: number;
}

const start = (): Box => ({
  key: "",
  x: [],
  y: [],
  z: [],
  vx: [],
  vy: [],
  vz: [],
  r: [],
  inside: [],
  held: -1,
  pushed: [],
  hand: [0, 0],
  shake: 0,
});

type Scene = { settings: PowderDriftLook; width: number; height: number; coarse: boolean };

const sizes = (look: PowderDriftLook) => {
  const [small, large] = [look.minSize, look.maxSize].sort((a, b) => a - b) as [number, number];
  return { small, large: Math.max(large, small + 0.002) };
};

const countOf = (look: PowderDriftLook, wide: number, coarse: boolean) => {
  const { small, large } = sizes(look);
  const mean = (small + large) / 2;
  const room = Math.floor((fullest * wide * look.boxDepth) / ((4 / 3) * Math.PI * mean ** 3));
  const asked = Math.round(look.count * (coarse ? 0.5 : 1));
  return Math.max(1, Math.min(mostBalls, asked, room));
};

/** Fills the box anew: poured in from above, or already lying on the floor. */
const fill = (box: Box, look: PowderDriftLook, wide: number, coarse: boolean, poured: boolean) => {
  const n = countOf(look, wide, coarse);
  const { small, large } = sizes(look);
  const deep = look.boxDepth;
  Object.assign(box, start(), { key: box.key });
  for (let i = 0; i < n; i++) {
    const r = small + (large - small) * scatter(i, 3);
    box.r.push(r);
    box.x.push(r + (wide - 2 * r) * scatter(i, 4));
    box.z.push(deep < 2 * r ? deep / 2 : r + (deep - 2 * r) * scatter(i, 5));
    // Poured, they come down a few at a time over about two seconds.
    box.y.push(poured ? -r - (i / n) * 2.4 - scatter(i, 6) * 0.3 : 1 - r - scatter(i, 6) * 0.9);
    box.vx.push(0);
    box.vy.push(poured ? 1.2 : 0);
    box.vz.push(0);
    box.inside.push(poured ? 0 : 1);
  }
  if (!poured) for (let i = 0; i < 70; i++) move(box, look, wide, { calm: true });
};

interface Hand {
  /** The pointer in the box, in box heights, and how much it is there. */
  x?: number;
  y?: number;
  near?: number;
  calm?: boolean;
}

/** One step of the simulation: gravity, the walls, the pointer and every pair that touches. */
const move = (box: Box, look: PowderDriftLook, wide: number, hand: Hand) => {
  const { x, y, z, vx, vy, vz, r, inside } = box;
  const n = r.length;
  const deep = look.boxDepth;
  const h = step / inner;
  const fall = 2.4 * look.gravity;
  const bounce = look.bounce;
  const wall = look.wallBounce;
  const grip = look.friction;
  const near = hand.near ?? 0;
  const lamp = 0.09 * look.pointerSize;
  const pull = look.pointerStrength * near;
  // The balls in order across the box, so each looks only at those near it from left to right.
  let largest = 0;
  for (let i = 0; i < n; i++) largest = Math.max(largest, r[i] ?? 0);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let sub = 0; sub < inner; sub++) {
    for (let i = 0; i < n; i++) {
      if (i === box.held) continue;
      vy[i] = (vy[i] ?? 0) + fall * h;
      // Weightless, they float about a little instead of hanging still.
      if (look.gravity < 0.2) {
        const t = box.shake * 0.3 + i;
        vx[i] = (vx[i] ?? 0) + Math.sin(t * 1.7 + i) * 0.04 * h;
        vy[i] = (vy[i] ?? 0) + Math.cos(t * 1.3 + i * 2) * 0.04 * h;
      }
      const air = Math.exp(-(hand.calm ? 6 : 0.5) * h);
      vx[i] = (vx[i] ?? 0) * air;
      vy[i] = (vy[i] ?? 0) * air;
      vz[i] = (vz[i] ?? 0) * air;
      if (
        hand.x !== undefined &&
        hand.y !== undefined &&
        pull > 0.01 &&
        look.pointer !== "parallax"
      ) {
        const [dx, dy] = [(x[i] ?? 0) - hand.x, (y[i] ?? 0) - hand.y];
        const far = Math.hypot(dx, dy) + 1e-4;
        const ri = r[i] ?? 0;
        if (look.pointer === "attract") {
          const k = (pull * 3 * h) / (1 + (far / 0.25) ** 2);
          vx[i] = (vx[i] ?? 0) - (dx / far) * k;
          vy[i] = (vy[i] ?? 0) - (dy / far) * k - fall * h * 0.7 * Math.exp(-far * 4);
        } else if (far < lamp + ri) {
          // The ball of light is firm: it shoves them out of its way.
          const out = lamp + ri - far;
          x[i] = (x[i] ?? 0) + (dx / far) * out * Math.min(1, pull);
          y[i] = (y[i] ?? 0) + (dy / far) * out * Math.min(1, pull);
          vx[i] = (vx[i] ?? 0) + (dx / far) * out * 40 * pull * h * 10;
          vy[i] = (vy[i] ?? 0) + (dy / far) * out * 40 * pull * h * 10;
        }
      }
      x[i] = (x[i] ?? 0) + (vx[i] ?? 0) * h;
      y[i] = (y[i] ?? 0) + (vy[i] ?? 0) * h;
      z[i] = (z[i] ?? 0) + (vz[i] ?? 0) * h;
    }
    // They barely move in a step, so sorting by insertion is nearly free.
    for (let a = 1; a < n; a++) {
      const one = order[a] ?? 0;
      const at = x[one] ?? 0;
      let b = a - 1;
      while (b >= 0 && (x[order[b] ?? 0] ?? 0) > at) {
        order[b + 1] = order[b] ?? 0;
        b--;
      }
      order[b + 1] = one;
    }
    for (let a = 0; a < n; a++) {
      const i = order[a] ?? 0;
      const ri = r[i] ?? 0;
      for (let b = a + 1; b < n; b++) {
        const j = order[b] ?? 0;
        const rj = r[j] ?? 0;
        const reach = ri + rj;
        const dx = (x[j] ?? 0) - (x[i] ?? 0);
        // Every ball further on lies further right, too far to touch.
        if (dx > ri + largest + 0.01) break;
        if (dx > reach || dx < -reach) continue;
        const dy = (y[j] ?? 0) - (y[i] ?? 0);
        if (dy > reach || dy < -reach) continue;
        const dz = (z[j] ?? 0) - (z[i] ?? 0);
        const square = dx * dx + dy * dy + dz * dz;
        if (square >= reach * reach) continue;
        const far = Math.sqrt(square) || 1e-6;
        const [nx, ny, nz] = [dx / far, dy / far, dz / far];
        // Heavier balls give way less; a held one not at all.
        let [wi, wj] = [1 / ri ** 3, 1 / rj ** 3];
        if (i === box.held) wi = 0;
        if (j === box.held) wj = 0;
        const total = wi + wj || 1;
        const overlap = reach - far;
        x[i] = (x[i] ?? 0) - nx * overlap * (wi / total);
        y[i] = (y[i] ?? 0) - ny * overlap * (wi / total);
        z[i] = (z[i] ?? 0) - nz * overlap * (wi / total);
        x[j] = (x[j] ?? 0) + nx * overlap * (wj / total);
        y[j] = (y[j] ?? 0) + ny * overlap * (wj / total);
        z[j] = (z[j] ?? 0) + nz * overlap * (wj / total);
        const [rx, ry, rz] = [
          (vx[j] ?? 0) - (vx[i] ?? 0),
          (vy[j] ?? 0) - (vy[i] ?? 0),
          (vz[j] ?? 0) - (vz[i] ?? 0),
        ];
        const along = rx * nx + ry * ny + rz * nz;
        if (along >= 0) continue;
        // A slow touch doesn't bounce, so a pile lies still.
        const e = along < -0.3 ? bounce : 0;
        const push = (-(1 + e) * along) / total;
        // Rubbing slows the sideways part of the touch.
        const [tx, ty, tz] = [rx - along * nx, ry - along * ny, rz - along * nz];
        const rub = Math.min(1, grip * 0.6) / total;
        vx[i] = (vx[i] ?? 0) + (tx * rub - nx * push) * wi;
        vy[i] = (vy[i] ?? 0) + (ty * rub - ny * push) * wi;
        vz[i] = (vz[i] ?? 0) + (tz * rub - nz * push) * wi;
        vx[j] = (vx[j] ?? 0) + (nx * push - tx * rub) * wj;
        vy[j] = (vy[j] ?? 0) + (ny * push - ty * rub) * wj;
        vz[j] = (vz[j] ?? 0) + (nz * push - tz * rub) * wj;
      }
    }
    for (let i = 0; i < n; i++) {
      const ri = r[i] ?? 0;
      if ((y[i] ?? 0) > ri) inside[i] = 1;
      const hit = (at: number[], speed: number[], low: number, high: number, give: number) => {
        const now = at[i] ?? 0;
        if (now >= low && now <= high) return false;
        at[i] = now < low ? low : high;
        const going = speed[i] ?? 0;
        if ((now < low && going < 0) || (now > high && going > 0))
          speed[i] = Math.abs(going) > 0.3 ? -going * give : 0;
        return now > high;
      };
      hit(x, vx, ri, wide - ri, wall);
      if (hit(y, vy, inside[i] ? ri : -99, 1 - ri, bounce)) {
        // On the floor it rolls to a stop.
        vx[i] = (vx[i] ?? 0) * (1 - grip * 0.25);
        vz[i] = (vz[i] ?? 0) * (1 - grip * 0.25);
      }
      hit(z, vz, Math.min(ri, deep / 2), Math.max(deep - ri, deep / 2), wall);
    }
  }
  // Too slow to see, it stops, so a pile never trembles.
  for (let i = 0; i < n; i++) {
    const fast = Math.abs(vx[i] ?? 0) + Math.abs(vy[i] ?? 0) + Math.abs(vz[i] ?? 0);
    if (fast < 0.012 && look.gravity >= 0.2) [vx[i], vy[i], vz[i]] = [0, 0, 0];
  }
  box.shake += step;
};

/** Where the eye looks from: the middle, or the pointer's side of it with parallax. */
const viewOf = (look: PowderDriftLook, wide: number, x: number, y: number, near: number) => {
  const lean = look.pointer === "parallax" ? 0.35 * look.pointerStrength * near : 0;
  return [wide / 2 + (wide / 2 - x) * lean, 0.5 + (0.5 - y) * lean, eye, wide];
};

const paintBox = (gl: WebGL2RenderingContext) => {
  const program = shaderProgram(gl, shade, place);
  if (!program) return undefined;
  const sheet = numberSheet(gl);
  let numbers = new Float32Array(0);
  let settled: Box | undefined;
  let settledKey = "";
  let clock = 0;

  const ready = (box: Box, scene: Scene, poured: boolean) => {
    const wide = scene.width / scene.height;
    const look = scene.settings;
    const key = JSON.stringify([
      countOf(look, wide, scene.coarse),
      look.minSize,
      look.maxSize,
      look.boxDepth,
    ]);
    if (box.key === key) return;
    box.key = key;
    fill(box, look, wide, scene.coarse, poured);
  };

  return {
    prepare() {},
    paint({ scene, now, seconds, fresh, use, sheet: into }: LightFrame<LitLook>, live: Box) {
      const { settings: look, width, height, still, palette } = scene;
      const wide = width / height;
      let box = live;
      if (still) {
        // The still frame is the same pile every time.
        const key = JSON.stringify([look, width, height, scene.coarse]);
        if (!settled || settledKey !== key) {
          settled = start();
          ready(settled, scene, false);
          settledKey = key;
        }
        box = settled;
      } else {
        // With no speed nothing would ever fall in, so the box starts full instead.
        ready(box, scene, look.entrance && look.speed > 0);
        const asked = !fresh || seconds > 0;
        const here = now.near > 0.02;
        const hand: Hand = here ? { x: now.x, y: now.y, near: now.near } : {};
        if (box.held >= 0) {
          // A held ball follows the pointer at its own depth, and takes its speed for a throw.
          const i = box.held;
          const s = eye / (eye + (box.z[i] ?? 0));
          const [px, py] = [scene.pointer.x / height, scene.pointer.y / height];
          const tx = wide / 2 + (px - wide / 2) / s;
          const ty = 0.5 + (py - 0.5) / s;
          const ri = box.r[i] ?? 0;
          const [gx, gy] = [
            Math.min(wide - ri, Math.max(ri, tx)),
            Math.min(1 - ri, Math.max(ri, ty)),
          ];
          const pace = Math.max(seconds, step);
          box.vx[i] = Math.max(-6, Math.min(6, (gx - (box.x[i] ?? 0)) / pace));
          box.vy[i] = Math.max(-6, Math.min(6, (gy - (box.y[i] ?? 0)) / pace));
          box.vz[i] = 0;
          box.x[i] = gx;
          box.y[i] = gy;
        }
        for (const wave of now.waves) {
          const name = `${wave.x.toFixed(4)},${wave.y.toFixed(4)}`;
          if (box.pushed.includes(name)) continue;
          box.pushed = [...box.pushed, name].slice(-3);
          for (let i = 0; i < box.r.length; i++) {
            const [dx, dy] = [(box.x[i] ?? 0) - wave.x, (box.y[i] ?? 0) - wave.y];
            const far = Math.hypot(dx, dy) + 1e-4;
            if (far > 0.35) continue;
            const kick = 3.2 * (1 - far / 0.35) * Math.max(0.3, look.pointerStrength);
            box.vx[i] = (box.vx[i] ?? 0) + (dx / far) * kick;
            box.vy[i] = (box.vy[i] ?? 0) + (dy / far) * kick - 0.6 * kick;
            box.vz[i] = (box.vz[i] ?? 0) + (scatter(i, 9) - 0.5) * kick;
          }
        }
        if (asked) {
          clock += Math.min(seconds, 0.1) * look.speed;
          while (clock >= step) {
            move(box, look, wide, hand);
            clock -= step;
          }
        }
      }

      const { x, y, z, r } = box;
      const n = r.length;
      const near = still ? 0 : now.near;
      const view = viewOf(look, wide, now.x, now.y, near);
      const lampAt = [now.x, now.y, look.boxDepth * 0.25];
      const lamp = look.pointer === "none" || look.pointer === "parallax" ? 0 : near;
      const order = Array.from({ length: n }, (_, i) => i).sort(
        (a, b) => (z[b] ?? 0) - (z[a] ?? 0),
      );
      // Across the box in order, so each ball looks for its neighbours only close by.
      const across = Array.from({ length: n }, (_, i) => i).sort(
        (a, b) => (x[a] ?? 0) - (x[b] ?? 0),
      );
      const place = new Int32Array(n);
      across.forEach((i, k) => {
        place[i] = k;
      });
      let largest = 0;
      for (let i = 0; i < n; i++) largest = Math.max(largest, r[i] ?? 0);
      const dark = palette.dark;
      const pieces = n + (dark ? 0 : n) + (lamp > 0.02 ? 1 : 0);
      const size = Math.ceil(pieces / row) * row * texels * 4;
      if (numbers.length !== size) numbers = new Float32Array(size);
      numbers.fill(0);
      let at = 0;
      const put = (i: number, kind: number, light: number, floor: number) => {
        const base = at * texels * 4;
        numbers.set([x[i] ?? 0, y[i] ?? 0, z[i] ?? 0, r[i] ?? 0], base);
        const spread = look.colorSpread;
        const hue =
          spread === "depth"
            ? (z[i] ?? 0) / Math.max(look.boxDepth, 1e-3)
            : spread === "pointer"
              ? Math.min(1, Math.hypot((x[i] ?? 0) - now.x, (y[i] ?? 0) - now.y) / 0.9)
              : scatter(i, 7);
        numbers.set([hue, light, floor, kind], base + 4);
        if (kind === 0) {
          // The balls nearest it, by how close they come to touching.
          const ri = r[i] ?? 0;
          const found: [number, number, number, number][] = [];
          const check = (k: number) => {
            const j = across[k] ?? 0;
            const dx = (x[j] ?? 0) - (x[i] ?? 0);
            if (Math.abs(dx) > ri * 1.6 + largest) return false;
            const [dy, dz] = [(y[j] ?? 0) - (y[i] ?? 0), (z[j] ?? 0) - (z[i] ?? 0)];
            const far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
            const gap = far - ri - (r[j] ?? 0);
            if (gap <= ri * 0.6 && found.length < 12)
              found.push([dx / far, dy / far, dz / far, Math.max(0, 1 - gap / (ri * 0.6))]);
            return true;
          };
          const k = place[i] ?? 0;
          for (let left = k - 1; left >= 0 && check(left); left--);
          for (let right = k + 1; right < n && check(right); right++);
          found.sort((a, b) => b[3] - a[3]);
          for (let k = 0; k < Math.min(shading, found.length); k++)
            numbers.set(found[k] ?? [0, 0, 0, 0], base + 8 + k * 4);
        }
        at++;
      };
      const floorOf = (i: number) =>
        Math.max(0, 1 - (1 - (y[i] ?? 0) - (r[i] ?? 0)) / ((r[i] ?? 1) * 0.8));
      if (!dark)
        for (const i of order) put(i, 2, 0, Math.max(0, 1 - (1 - (y[i] ?? 0) - (r[i] ?? 0)) * 3));
      let lampDone = lamp <= 0.02;
      for (const i of order) {
        if (!lampDone && (z[i] ?? 0) < (lampAt[2] ?? 0)) {
          numbers.set([now.x, now.y, lampAt[2] ?? 0, 0.09 * look.pointerSize], at * texels * 4);
          numbers.set([0, lamp * look.lightStrength, 0, 1], at * texels * 4 + 4);
          at++;
          lampDone = true;
        }
        const [dx, dy] = [(x[i] ?? 0) - now.x, (y[i] ?? 0) - now.y];
        let lit = lamp * Math.exp(-(dx * dx + dy * dy) / (0.3 * look.pointerSize) ** 2);
        // A click's ring lights the balls it passes; the oldest of three fades before a fourth.
        for (const [k, wave] of (still ? [] : now.waves).entries()) {
          const front = Math.hypot((x[i] ?? 0) - wave.x, (y[i] ?? 0) - wave.y) - wave.age * 0.6;
          const newest = now.waves.length === 3 ? (now.waves[2]?.age ?? 1) : 1;
          const fade = k === 0 && now.waves.length === 3 ? Math.max(0, 1 - newest / 0.48) : 1;
          lit += Math.exp(-((front / 0.07) ** 2)) * Math.max(0, 1 - wave.age / 2.4) * fade;
        }
        put(i, 0, Math.min(1.5, lit) * look.lightStrength, floorOf(i));
      }
      if (!lampDone) {
        numbers.set([now.x, now.y, lampAt[2] ?? 0, 0.09 * look.pointerSize], at * texels * 4);
        numbers.set([0, lamp * look.lightStrength, 0, 1], at * texels * 4 + 4);
        at++;
      }
      sheet.put(numbers, row * texels, numbers.length / (row * texels * 4));
      const colors = palette.colors.map((c) => c.map((v) => v / 255));
      use(program, {
        uBalls: 0,
        uView: view,
        uLamp: lampAt,
        uCount: Math.max(1, colors.length - 1),
        uLook: [finishes.indexOf(look.finish), look.shadow, look.lightStrength, 0],
        uKey: [1, 1, 1].map((one, k) => one * 0.65 + (colors.at(-1)?.[k] ?? 1) * 0.35),
        uLampColor: colors.at(-1) ?? [1, 1, 1],
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, into.buffer);
      gl.viewport(0, 0, into.width, into.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, at * 6);
      gl.disable(gl.BLEND);
    },
    press(px: number, py: number, scene: Scene, box: Box) {
      const look = scene.settings;
      if (!look.grab || scene.settings.pointer === "none") return false;
      const wide = scene.width / scene.height;
      let best = -1;
      let nearest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < box.r.length; i++) {
        const s = eye / (eye + (box.z[i] ?? 0));
        const sx = wide / 2 + ((box.x[i] ?? 0) - wide / 2) * s;
        const sy = 0.5 + ((box.y[i] ?? 0) - 0.5) * s;
        if (Math.hypot(px - sx, py - sy) > (box.r[i] ?? 0) * s) continue;
        if ((box.z[i] ?? 0) < nearest) [best, nearest] = [i, box.z[i] ?? 0];
      }
      box.held = best;
      return best >= 0;
    },
    letGo(_scene: Scene, box: Box) {
      box.held = -1;
    },
    act(box: Box) {
      // A shake throws every ball up and about.
      for (let i = 0; i < box.r.length; i++) {
        box.vy[i] = (box.vy[i] ?? 0) - 1.6 - scatter(i + box.shake, 1) * 1.6;
        box.vx[i] = (box.vx[i] ?? 0) + (scatter(i + box.shake, 2) - 0.5) * 2.4;
        box.vz[i] = (box.vz[i] ?? 0) + (scatter(i + box.shake, 3) - 0.5) * 1.2;
      }
    },
    release() {
      program.release();
      sheet.release();
    },
  };
};

/** Draws the box of balls, or nothing without WebGL2. */
export const createBox = litPainter(paintBox, start, { rest: 20, floor: 0.6, gap: 0.5 }, (look) => [
  look.lightColor,
]);
