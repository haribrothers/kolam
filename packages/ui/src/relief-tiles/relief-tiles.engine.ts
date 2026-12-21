// A floor of glossy, cushion-like tiles in perspective, rolling in broad swells and grazed by two
// coloured lights. Each pixel finds the point of the floor it sees: a ray from the eye meets the
// swell's surface after a few steps, as the swell is broad and smooth. Each tile is then a rigid
// cushion that rides the swell at its middle, tipped as the swell is there, and is lit from its
// own domed, rolled-edge shape.
import { scatter, shaderProgram } from "../../lib/background/background";
import {
  hushKit,
  hushValues,
  type LightFrame,
  lightFragment,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { ReliefTilesLook } from "./styles";

type Place = [number, number];

// uView: the horizon's height in the box, the eye's height and the slant, and how far off the
// floor fades into the page. uTile: half a tile, its corner, how wide its edge rolls, its dome;
// uSurf: swell height, wavelength, gloss, 1 for round tiles. uPulse: two rings' middles and ages;
// uRing: their strength, speed, width. uStrike: the clicks' rings. uHand: where the pointer is on
// the floor, how much it lifts and how far. uL1, uL2: the lights. uMore: how far each reaches,
// how far the entrance has lit, the middle tile.
const tiles = `${lightFragment}${hushKit}
uniform vec4 uView, uTile, uSurf, uHand, uMore;
uniform vec3 uPulse[2], uStrike[3], uL1, uL2, uRing;
uniform vec2 uTurn;
uniform float uBox;
float bell(float x) { return exp(-x * x); }
vec2 toGrid(vec2 p) { return mat2(uTurn.x, -uTurn.y, uTurn.y, uTurn.x) * p; }
vec2 toFloor(vec2 g) { return mat2(uTurn.x, uTurn.y, -uTurn.y, uTurn.x) * g; }
float ring(vec2 p, vec3 r, float pace, float strength) {
  if (r.z <= 0.0) return 0.0;
  return strength * bell((length(p - r.xy) - r.z * pace) / (1.3 * uRing.z)) * exp(-0.16 * r.z) * smoothstep(0.0, 0.6, r.z);
}
// How high the floor is at p: swells that lift whole rows, rings and the pointer.
float swell(vec2 p) {
  vec2 g = toGrid(p);
  float k = 6.2832 / (10.0 * uSurf.y), s = uSeed * 0.37;
  float h = 0.55 * sin(g.y * k + uTime * 0.5 + s) + 0.32 * sin(dot(g, vec2(0.8, 0.6)) * k * 1.45 - uTime * 0.4 + 2.0 * s) + 0.16 * sin(dot(g, vec2(-0.55, 0.83)) * k * 2.4 + uTime * 0.66);
  h *= uSurf.x;
  for (int i = 0; i < 2; i++) h += ring(p, uPulse[i], 3.2 * uRing.y, 0.75 * uRing.x);
  for (int i = 0; i < 3; i++) h += ring(p, uStrike[i], 4.0, 1.5);
  vec2 d = p - uHand.xy;
  return h + uHand.z * exp(-dot(d, d) / (uHand.w * uHand.w));
}
// A cushion's own height over its middle, q from -0.5 to 0.5 across.
float cushion(vec2 q) {
  float half_ = uTile.x;
  vec2 e = abs(q) - half_ + uTile.y;
  float edge = uSurf.w > 0.5 ? length(q) - half_ : length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uTile.y;
  float u = clamp(-edge / uTile.z, 0.0, 1.0);
  return uTile.w * (0.14 * sqrt(1.0 - (1.0 - u) * (1.0 - u)) + 0.2 * max(1.0 - dot(q, q) / (half_ * half_ * 2.0), 0.0)) - (edge > 0.0 ? 0.05 : 0.0);
}
vec3 shine(vec3 n, vec3 view, vec3 at, vec3 lamp, vec3 hue, float rim, float own) {
  vec3 to = lamp - at;
  float far = length(to);
  vec3 l = to / far;
  float reach = 1.0 / (1.0 + far * far / (uMore.x * uMore.x));
  vec3 mid = normalize(l + view);
  float facing = max(dot(n, mid), 0.0);
  float gloss = uSurf.z * (0.75 + 0.5 * own);
  float spec = pow(facing, 14.0 + 240.0 * gloss) * (0.5 + 3.2 * gloss) + pow(facing, 5.0) * 0.22 * (0.4 + gloss);
  float side = pow(max(dot(normalize(n.xz + 1e-4), normalize(l.xz + 1e-4)), 0.0), 2.0) * rim;
  return hue * reach * (0.32 * max(dot(n, l), 0.0) + spec + 1.4 * side);
}
void main() {
  vec2 p = at();
  float wide = uResolution.x / uResolution.y;
  float v = max(p.y - uView.x, 1e-3), x = p.x - 0.5 * wide;
  // The point of the floor this pixel sees: the ray from the eye meets the swell.
  float h = 0.0;
  vec2 f;
  for (int i = 0; i < 3; i++) {
    float k = (uView.y - h) / v;
    f = vec2(x * k, k * uView.z);
    // Far off the ray only grazes the floor, so the swell is let down there and never folds.
    h = swell(f) * smoothstep(uView.w * 1.2, uView.w * 0.5, f.y);
  }
  vec2 g = toGrid(f) + uSeed * 0.618;
  vec2 id = floor(g), q = g - id - 0.5;
  vec2 middle = toFloor(id + 0.5 - uSeed * 0.618);
  // Each tile rides the swell at its middle, tipped as the swell is there.
  float centre = swell(middle);
  vec2 tip = vec2(swell(middle + toFloor(vec2(0.5, 0))), swell(middle + toFloor(vec2(0, 0.5)))) - centre;
  ivec3 cell = ivec3(ivec2(id), 3);
  float own = rnd(cell);
  tip = tip * 2.0 + (vec2(rnd(cell + 1), rnd(cell + 2)) - 0.5) * 0.05;
  float e = 0.012;
  vec2 bump = vec2(cushion(q + vec2(e, 0)) - cushion(q - vec2(e, 0)), cushion(q + vec2(0, e)) - cushion(q - vec2(0, e))) / (2.0 * e);
  vec2 slope = tip + bump;
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  n = vec3(toFloor(n.xz), n.y).xzy;
  // How far inside its outline a place is, for the gap and the bright edge.
  vec2 r = abs(q) - uTile.x + uTile.y;
  float edge = uSurf.w > 0.5 ? length(q) - uTile.x : length(max(r, 0.0)) + min(max(r.x, r.y), 0.0) - uTile.y;
  float px = 0.75 * length(fwidth(g));
  float inside = smoothstep(px, -px, edge);
  float rim = smoothstep(0.0, 0.25 * uTile.z, -edge) * smoothstep(1.2 * uTile.z, 0.25 * uTile.z, -edge);
  vec3 at_ = vec3(f.x, centre + dot(tip, q), f.y);
  vec3 view = normalize(vec3(0.0, uView.y, 0.0) - at_);
  // Dark tiles under the lights on a dark page; pale glazed ones on a light page, so that text on
  // top keeps its contrast without the floor being cleared away behind it.
  vec3 body = (uDark > 0.5 ? uColors[0] * 0.07 : mix(vec3(1), uColors[0], 0.14)) * (0.85 + 0.3 * own);
  vec3 lamps = shine(n, view, at_, uL1, uColors[1], rim, own) + shine(n, view, at_, uL2, uColors[2], rim, fract(own * 7.0));
  vec3 light = body * (uDark > 0.5 ? 0.4 + 0.6 * max(n.y, 0.0) : 0.55 + 0.4 * n.y) + lamps * (uDark > 0.5 ? 1.0 : 0.55);
  light *= mix(uDark > 0.5 ? 0.06 : 0.35, 1.0, inside);
  // It fades into the page far off, and lights up tile by tile from the middle at first.
  float fade = smoothstep(uView.w, uView.w * 0.45, f.y) * smoothstep(0.0, 0.03, p.y);
  float lit = smoothstep(0.0, 1.5, uMore.y - length(id - uMore.zw) - 2.0 * own);
  float a = fade * lit * mix(0.35, 1.0, inside) * (1.0 - 0.6 * hush(p * uBox));
  if (uDark > 0.5) o = vec4(light * a, 1);
  else o = vec4(min(light, 1.0) * a, a);
}`;

/**
 * Where the eye is, for a box of this shape: the horizon's height in the box, the eye's height and
 * the slant, so that a tile a little above the middle is `cell` px wide.
 */
const viewOf = (look: ReliefTilesLook, height: number, coarse: boolean) => {
  const horizon = -(0.06 + 1.1 * look.tilt ** 1.6);
  const slant = 2.4 - 1.4 * look.tilt;
  // A coarse pointer draws a quarter as many tiles.
  const cell = look.cell * look.zoom * (coarse ? 2 : 1);
  const eye = ((0.4 - horizon) * height) / cell;
  return { horizon, slant, eye };
};

const paintTiles = (gl: WebGL2RenderingContext) => {
  const program = shaderProgram(gl, tiles);
  if (!program) return undefined;
  return {
    colors: (look: ReliefTilesLook) => [look.color, look.light1, look.light2].map(tokenColor),
    paint({ now, scene, use, cover, sheet }: LightFrame<ReliefTilesLook>) {
      const { settings: look, width, height, still, coarse } = scene;
      const wide = width / Math.max(1, height);
      const { horizon, slant, eye } = viewOf(look, height, coarse);
      const floorAt = (x: number, y: number): Place => {
        const k = eye / Math.max(0.02, y - horizon);
        return [(x - wide / 2) * k, k * slant];
      };
      const middle = floorAt(wide / 2, 0.58);
      const across = (wide / 2) * (eye / (0.5 - horizon));
      const deep = middle[1];
      const turn = (look.angle * Math.PI) / 180;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const grid = (at: Place): Place => [
        c * at[0] + s * at[1] + look.seed * 0.618,
        -s * at[0] + c * at[1] + look.seed * 0.618,
      ];
      const t = now.time;
      // Rings of raised tiles, one every `pulseGap` seconds, from the middle or from anywhere.
      const rings = [0, 1].flatMap((back) => {
        const turnOf = Math.floor(t / look.pulseGap) - back;
        const age = t - turnOf * look.pulseGap;
        if (look.pulse <= 0 || turnOf < 0) return [0, 0, 0];
        const from =
          look.pulseFrom === "center"
            ? middle
            : floorAt(
                wide * (0.15 + 0.7 * scatter(turnOf, look.seed)),
                0.4 + 0.5 * scatter(turnOf, look.seed + 1),
              );
        return [...from, age];
      });
      const strikes = [0, 1, 2].flatMap((i) => {
        const one = now.waves[i];
        return one ? [...floorAt(one.x, one.y), Math.max(one.age, 1e-3)] : [0, 0, 0];
      });
      const hand = floorAt(now.x, now.y);
      const lift = (look.pointerEffect === "rise" ? 1 : -0.7) * now.near * look.pointerPull;
      const drift = still ? 0 : t;
      const sway = (rate: number, phase: number) => Math.sin(drift * rate + phase);
      const lamps: Record<ReliefTilesLook["lighting"], [number[], number[]]> = {
        split: [
          [
            -1.15 * across + 0.25 * across * sway(0.13, 0),
            1.3,
            deep * (0.75 + 0.3 * sway(0.11, 1)),
          ],
          [1.15 * across + 0.25 * across * sway(0.12, 2), 1.3, deep * (1.15 + 0.3 * sway(0.09, 3))],
        ],
        behind: [
          [-0.7 * across + 0.3 * across * sway(0.1, 0), 1.1, deep * (2.1 + 0.3 * sway(0.08, 1))],
          [0.7 * across + 0.3 * across * sway(0.09, 2), 1.1, deep * (2.4 + 0.3 * sway(0.07, 3))],
        ],
        above: [
          [
            -0.45 * across + 0.3 * across * sway(0.11, 0),
            eye * 0.7,
            deep * (0.7 + 0.2 * sway(0.1, 1)),
          ],
          [
            0.45 * across + 0.3 * across * sway(0.1, 2),
            eye * 0.7,
            deep * (1.1 + 0.2 * sway(0.08, 3)),
          ],
        ],
      };
      const [one, two] = lamps[look.lighting];
      const gapShare = look.gap / (look.cell * look.zoom * (coarse ? 2 : 1));
      const half = 0.5 - gapShare / 2;
      use(program, {
        ...hushValues(scene),
        uView: [horizon, eye, slant, deep * (1.1 + 1.8 * look.depth)],
        uTile: [
          half,
          look.shape === "round" ? 0 : look.roundness * half * 0.9,
          0.04 + 0.3 * look.softness * half,
          0.25 + 1.5 * look.bulge,
        ],
        uSurf: [look.height, look.waveSize, look.gloss, look.shape === "round" ? 1 : 0],
        uTurn: [c, s],
        uPulse: rings,
        uRing: [look.pulse, look.pulseSpeed, look.pulseWidth],
        uStrike: look.clickEffect ? strikes : [0, 0, 0, 0, 0, 0, 0, 0, 0],
        uHand: [...hand, look.followPointer ? lift * 0.9 : 0, 2.4 * look.pointerSize],
        uL1: one,
        uL2: two,
        uMore: [
          across *
            (look.lighting === "behind" ? 3.2 : look.lighting === "above" ? 1.3 : 1.7) *
            look.scale,
          still || !look.entrance ? 999 : now.age * 10,
          ...grid(middle).map(Math.floor),
        ],
        uBox: height,
      });
      cover(sheet);
    },
    release: () => program.release(),
  };
};

/** Draws the floor, or nothing without WebGL2. */
export const createReliefTiles = (canvas: HTMLCanvasElement) =>
  lightPainter<ReliefTilesLook>(canvas, paintTiles, { rest: 20, wave: 4, gap: 0.35, floor: 0.52 });
