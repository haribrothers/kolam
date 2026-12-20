// A flight through a night sky. Every star is worked out on the graphics card from its number, so
// the whole sky is one draw: its place in one of a few layers of depth, how near the flight has
// brought it, its glow and its flares. A click stretches them all into streaks for a moment.
import { shaderProgram } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { type LitLook, litPainter } from "./powder-drift-light.engine";

const mostStars = 3000;
/** Each star the count asks for brings this many plain ones with it, so the sky is full. */
const faint = 2;
const pointers = ["repel", "attract", "parallax", "none"];

const place = `${lightKit}
uniform vec4 uFly, uStar, uMore, uHand;
uniform vec2 uMiddle;
out vec2 vQ;
flat out vec4 vStar;
flat out vec3 vColor;
flat out vec2 vSpin;
void main() {
  int i = gl_VertexID / 6;
  // Past the count, the plain ones: a little dimmer, with no flare or halo.
  float dim = float(i) < uHand.y ? 1.0 : 0.0;
  float h1 = rnd(ivec3(i, 1, uSeed)), h2 = rnd(ivec3(i, 2, uSeed)), h3 = rnd(ivec3(i, 3, uSeed));
  float h4 = rnd(ivec3(i, 4, uSeed)), h5 = rnd(ivec3(i, 5, uSeed)), h6 = rnd(ivec3(i, 6, uSeed));
  float layers = uFly.w, wide = uResolution.x / uResolution.y;
  // Its layer and how far into it: the layers come nearer together as the flight goes on.
  float z = fract((floor(h1 * layers) + h2 * (layers < 1.5 ? 1.0 : 0.4)) / layers - uFly.x * uMore.x);
  float far = mix(0.06, 1.0, z);
  vec2 off = (vec2(h3 * wide, h4) - vec2(0.5 * wide, 0.5)) * 1.15;
  float c = cos(uFly.z), s = sin(uFly.z);
  off = mat2(c, s, -s, c) * off;
  vec2 p = uMiddle + off / far;
  // Out of the pointer's way, toward it, or the near ones shifting past the far ones.
  vec2 hand = uPointer.xy, d = p - hand;
  float reach = uHand.z, near = uPointer.z * exp(-dot(d, d) / (reach * reach));
  if (uHand.x == 0.0) p += normalize(d + 1e-5) * near * reach * 0.55;
  else if (uHand.x == 1.0) p -= d * near * 0.45;
  else if (uHand.x == 2.0) p += (vec2(0.5 * wide, 0.5) - hand) * uPointer.z * 0.12 / far;
  float big = pow(h5, 7.0) * uStar.y * dim;
  float r = uStar.x * (0.9 + 3.4 * big) * clamp(0.3 / far, 0.7, 3.5) / uResolution.y * uPx;
  float fade = smoothstep(1.0, 0.86, z) * smoothstep(0.0, 0.08, z);
  // The far ones dim with depth; each glints a little, slowly.
  float bright = (0.55 + 0.6 * min(1.0, big * 1.6 + 0.2)) * fade * mix(1.0, 1.25 - z, uMore.w) * (0.85 + 0.15 * dim);
  // A click streaks only the stars the count asks for, so a fuller sky never makes it glare.
  bright *= 1.0 - (1.0 - dim) * uFly.y;
  bright *= 1.0 - uMore.z * 0.5 * (0.5 + 0.5 * sin(uTime * (0.6 + h6 * 1.8) + h6 * 40.0));
  // A click stretches each star back along its flight.
  vec2 way = normalize(off + 1e-5) * uMore.x;
  float streak = uFly.y * length(off) * 0.5 / max(far, 0.12);
  float flare = big > 0.25 ? uStar.z * (5.0 + 20.0 * big) * r : 0.0;
  // The large ones sit in a soft round halo of their own.
  float halo = r * (2.0 + 4.0 * uMore.y + 16.0 * big);
  float across = max(halo, flare), along = across + streak * 0.5;
  int k = abs(gl_VertexID % 6 - 2);
  vec2 corner = vec2(k % 2, k / 2) * 2.0 - 1.0;
  vec2 side = vec2(-way.y, way.x);
  vec2 q = vec2(corner.x * along - streak * 0.5, corner.y * across);
  vec2 at = p + way * q.x + side * q.y;
  gl_Position = vec4(at.x / wide * 2.0 - 1.0, 1.0 - at.y * 2.0, 0, 1);
  // In star radii, with the streak running back from the star along x.
  vQ = q / r;
  vStar = vec4(streak / r, flare / r, bright, uMore.y);
  vColor = mix(vec3(1), ramp(h6), clamp(0.3 + uStar.w, 0.0, 1.0));
  // Flares point the same way on every star, as a lens would draw them: turned back from its streak.
  vSpin = vec2(uFly.z + 0.6 - atan(way.y, way.x), big);
}`;

const shine = `${lightFragment}
in vec2 vQ;
flat in vec4 vStar;
flat in vec3 vColor;
flat in vec2 vSpin;
void main() {
  // Its distance from the streak, which is a point when there is none.
  vec2 q = vQ;
  float t = clamp(-q.x, 0.0, vStar.x);
  float d = length(vec2(q.x + t, q.y));
  float core = exp(-d * d * 1.2);
  float tail = vStar.x > 0.5 ? 1.0 - t / max(vStar.x, 1e-3) : 1.0;
  float glow = exp(-d * 0.9) * 0.22 * vStar.w;
  float wide = 1.0 + 10.0 * vSpin.y;
  float light = core * tail + glow + exp(-d * d / (wide * wide) * 2.0) * min(0.3, vSpin.y * 0.8);
  if (vStar.y > 0.0) {
    float c = cos(vSpin.x), s = sin(vSpin.x);
    vec2 f = mat2(c, s, -s, c) * q;
    float rays = exp(-abs(f.y) * 2.2) * exp(-abs(f.x) * 3.0 / vStar.y) + exp(-abs(f.x) * 2.2) * exp(-abs(f.y) * 3.0 / vStar.y);
    light += rays * 0.8;
  }
  light *= vStar.z;
  if (light < 0.002) discard;
  if (uDark > 0.5) o = vec4(vColor * light, light);
  else {
    float a = min(1.0, light);
    o = vec4(vColor * 0.55 * a, a);
  }
}`;

const haze = `${lightFragment}${noiseKit}
uniform float uHaze;
void main() {
  // Broad clouds of far light behind the stars, brightest along a band, so the sky has depth.
  vec2 p = at();
  float band = exp(-pow((p.y - 0.6 + 0.35 * (p.x - 0.8)) * 1.6, 2.0));
  float n = 0.55 * soft(p * 1.4 + uTime * 0.01, 1) + 0.3 * soft(p * 3.1, 2) + 0.15 * soft(p * 7.3, 4);
  n *= n * 1.4;
  float a = (0.3 + band) * n * uHaze;
  vec3 c = ramp(soft(p * 1.3, 3));
  o = uDark > 0.5 ? vec4(c * a, a) : vec4(c * a * 0.5, a * 0.5);
}`;

interface Flight {
  flight: number;
  warp: number;
  turn: number;
  /** Seconds since the last click, and the clicks already answered. */
  since: number;
  kicked: string[];
}

const start = (): Flight => ({ flight: 0.37, warp: 0, turn: 0, since: 99, kicked: [] });

const paintFly = (gl: WebGL2RenderingContext) => {
  const stars = shaderProgram(gl, shine, place);
  const sky = shaderProgram(gl, haze);
  if (!stars || !sky) return undefined;
  return {
    paint({ scene, now, seconds, use, cover, sheet }: LightFrame<LitLook>, fly: Flight) {
      const { settings: look, width, height, still, coarse } = scene;
      const toward = look.heading === "away" ? -1 : 1;
      if (!still) {
        for (const { x, y } of now.waves) {
          const name = `${x.toFixed(4)},${y.toFixed(4)}`;
          if (fly.kicked.includes(name)) continue;
          fly.kicked = [...fly.kicked, name].slice(-3);
          fly.since = 0;
        }
        const time = Math.min(seconds, 0.1);
        fly.since += time;
        // Quickly up to full speed, held about a second, then slowly down: never a jump.
        const goal = fly.since < 1 ? 1 : 0;
        fly.warp += (goal - fly.warp) * (1 - Math.exp(-time / (goal > fly.warp ? 0.06 : 0.5)));
        fly.flight += time * look.speed * 0.07 * (1 + fly.warp * 9);
        fly.turn += time * look.speed * 0.012 * look.turn;
      }
      const warp = still ? 0 : fly.warp;
      const wide = width / height;
      use(sky, { uHaze: 0.12 + look.glow * 0.3 });
      cover(sheet);
      const count = Math.min(mostStars, Math.round(look.count * (coarse ? 0.5 : 1)));
      use(stars, {
        uFly: [fly.flight, warp, fly.turn, Math.max(1, Math.round(look.layers))],
        uStar: [look.size, look.sizeVariety, look.flare, look.hueSpread],
        uMore: [toward, look.glow, look.twinkle, look.depth],
        uHand: [pointers.indexOf(look.pointer), count, look.pointerRadius / height, 0],
        uMiddle: [wide / 2, 0.5],
      });
      gl.enable(gl.BLEND);
      if (scene.palette.dark) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, count * (1 + faint) * 6);
      gl.disable(gl.BLEND);
    },
    release() {
      stars.release();
      sky.release();
    },
  };
};

/** Draws the flight through the stars, or nothing without WebGL2. */
export const createFly = litPainter(paintFly, start, { rest: 20, gap: 0.5 });
