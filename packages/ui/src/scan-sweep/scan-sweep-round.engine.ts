// The dial: hairlines worked out for each pixel on a plane that can lie back like a floor, an arm
// with its afterglow, and over it the contacts, each a small square of its own.
import { scatter, shaderProgram } from "../../lib/background/background";
import {
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
} from "../../lib/light-pass/light-pass";
import { heading, opens, scanColors, scanInk } from "./scan-sweep.engine";
import type { ScanSweepLook } from "./styles";

/** The most contacts it draws: its own sixteen, the ones it is given and the pointer. */
const most = 40;
/** How far the eye is from the dial, in box heights, and how much of the box a dial of 1 fills. */
const eye = 1.4;
const full = 0.49;
/** The last, faint ring lies this far outside the dial. */
const outer = 1.08;
/** Seconds between two rings of the pulse, and how many are out at once. */
const beat = 1.7;
const pulses = 3;

// uDial: its middle, its radius, its tilt. uArm: the arm's angle, which way it turns, the mode.
const kit = `
uniform vec4 uDial;
uniform vec3 uArm;
uniform float uOpen, uLine, uTrailing;
`;

const dial = `${lightFragment}${kit}${scanInk}
uniform vec4 uGrid;
uniform float uClutter;
// How much of a hairline covers the pixel: off is how far it is, and px how far one pixel goes.
float slope(float x) { return max(length(vec2(dFdx(x), dFdy(x))), 1e-6); }
float hair(float off, float px, float wide) {
  float w = wide * uPx;
  return clamp(0.5 * max(w, 1.0) + 0.5 - abs(off) / px, 0.0, 1.0) * min(w, 1.0);
}
float bell(float x) { return exp(-x * x); }
void main() {
  // The pixel's place on the dial, 1 at its rim.
  vec2 s = at() - uDial.xy;
  float c = cos(uDial.w), n = sin(uDial.w);
  float back = c * ${eye} + s.y * n;
  vec2 p = vec2(0, s.y * ${eye} / max(back, 1e-3));
  p.x = s.x * (${eye} - p.y * n) / ${eye};
  p /= uDial.z;
  float r = length(p);
  float one = slope(r);
  float angle = atan(p.y, p.x);
  // What has just been passed: 0 at the arm, or at the ring of the pulse just outside.
  float past, hot = 0.0, glow;
  float arm = 0.0;
  if (uArm.z < 0.5) {
    past = mod(uArm.y * (uArm.x - angle), TAU);
    glow = pow(max(1.0 - past / (TAU * (0.1 + 0.8 * uTrailing)), 0.0), 1.45);
    vec2 way = vec2(cos(uArm.x), sin(uArm.x));
    arm = hair(p.x * way.y - p.y * way.x, slope(p.x * way.y - p.y * way.x), uLine * 1.6) * step(0.0, dot(p, way));
    hot = exp(-past * 16.0);
    past /= TAU / 4.0;
  } else {
    float ring = fract(uTime / ${(beat * pulses).toFixed(2)} * ${pulses}.0);
    float lane = r / ${outer} * ${pulses}.0 - ring;
    float behind = fract(-lane);
    past = behind * ${beat};
    float gone = (r / ${outer} + behind / ${pulses}.0);
    glow = pow(max(1.0 - behind / (0.2 + 0.8 * uTrailing), 0.0), 2.4) * (1.05 - 0.65 * gone) * step(gone, 1.0);
    float off = (fract(lane + 0.5) - 0.5);
    arm = hair(off, one * ${(pulses / outer).toFixed(3)}, uLine * 1.8) * (1.1 - 0.6 * r) * step(0.03, r);
    hot = exp(-behind * 9.0) * (1.0 - 0.6 * r) * step(gone, 1.0);
  }
  float awake = smoothstep(0.55, 1.0, uOpen);
  float in_ = step(r, 1.0);
  float on = in_ * awake;
  glow *= on;

  // The grid: rings, spokes, a cross with ticks, and the bearing scale round it.
  float g = 0.0, ringed = 0.0;
  float k = r * uGrid.x;
  float near = floor(k + 0.5);
  float drawn = smoothstep(0.0, 0.08, uOpen * 1.5 - 0.06 * near);
  float sweep = smoothstep(0.0, 0.02, uOpen * 2.4 - 0.11 * near - 0.6 * fract(angle / TAU + 0.25));
  if (near > 0.5 && near < uGrid.x + 0.5) ringed = hair(k - near, one * uGrid.x, uLine) * (near > uGrid.x - 0.5 ? 1.0 : 0.62) * sweep;
  g = ringed;
  g = max(g, hair(r - ${outer}, one, uLine) * 0.35 * drawn);
  // Across the lines that run out from the middle, a pixel goes this far.
  float around = slope(dot(p, vec2(0.6, 0.8)));
  around = max(around, 0.5 * (slope(p.x) + slope(p.y)) * 0.8);
  float rest_ = smoothstep(0.25, 0.7, uOpen);
  if (uGrid.y > 0.5) {
    float step_ = TAU / uGrid.y;
    float turn = angle - step_ * floor(angle / step_ + 0.5);
    g = max(g, hair(r * sin(turn), around, uLine) * 0.34 * in_ * smoothstep(0.08, 0.14, r) * rest_);
  }
  vec2 q = abs(p);
  float across = max(q.x, q.y), off = min(q.x, q.y);
  g = max(g, max(hair(p.x, slope(p.x), uLine), hair(p.y, slope(p.y), uLine)) * 0.55 * in_ * rest_);
  if (uGrid.z > 0.5) {
    float tick = across * uGrid.x * 5.0;
    float whole = abs(floor(tick + 0.5) - 5.0 * floor(floor(tick + 0.5) / 5.0 + 0.5)) < 0.5 ? 0.022 : 0.011;
    g = max(g, hair(tick - floor(tick + 0.5), slope(q.x > q.y ? p.x : p.y) * uGrid.x * 5.0, uLine) * step(off, whole) * in_ * 0.7 * rest_);
    float deg = angle / TAU * 180.0;
    float id = floor(deg + 0.5);
    float long_ = mod(id, 15.0) < 0.5 ? 0.07 : mod(id, 5.0) < 0.5 ? 0.04 : 0.02;
    float turn = (deg - id) / 180.0 * TAU;
    g = max(g, hair(r * sin(turn), around, uLine) * step(1.0, r) * step(r, 1.0 + long_) * 1.1 * rest_);
  }

  // Light from the pointer and from a click's ring.
  vec2 h = at() - uPointer.xy;
  float lit = exp(-dot(h, h) / (uReach * uReach * 1.3)) * uPointer.z;
  float sent = 0.0;
  for (int i = 0; i < ${3}; i++) if (uWaves[i].z > 0.0) {
    vec2 w = uWaves[i].xy - uDial.xy;
    float deep = c * ${eye} + w.y * n;
    vec2 at_ = vec2(0, w.y * ${eye} / max(deep, 1e-3));
    at_.x = w.x * (${eye} - at_.y * n) / ${eye};
    float off_ = length(p - at_ / uDial.z) - uWaves[i].z * 0.85;
    float dim = exp(-uWaves[i].z * 0.8);
    sent += hair(off_, slope(length(p - at_ / uDial.z)), uLine * 1.5) * dim;
    lit += 0.9 * exp(-abs(off_) * 7.0) * step(off_, 0.0) * dim + 0.5 * bell(off_ / 0.05) * dim;
  }
  float seen = step(r, ${(outer + 0.02).toFixed(2)});
  // Far away on a floor the lines crowd together, so they fade there.
  float thin = clamp(0.35 / max(one * uGrid.x, 1e-4), 0.0, 1.0);
  g *= seen * mix(1.0, thin, step(0.01, uDial.w));
  float warm = clamp(1.1 * glow + lit, 0.0, 1.0);
  add(mix(uColors[0], uColors[1], warm), g * (uGrid.w * 1.65 + 1.1 * glow * 0.8 + 0.9 * lit));

  // The afterglow, with a fine speckle in it.
  float speck = 0.62 + 0.76 * rnd(ivec3(gl_FragCoord.xy / max(uPx, 1.0), 2));
  add(uColors[1], glow * speck * (0.16 + 0.3 * glow));
  add(mix(uColors[1], uColors[2], 0.35), hot * 0.5 * on);
  add(uColors[1], lit * 0.05 * seen * speck);

  // Clutter: small echoes in drifts, lit as they are passed.
  vec2 cell = p * 58.0;
  ivec3 own = ivec3(floor(cell), int(uSeed));
  vec2 f = fract(cell) - 0.12 - 0.76 * vec2(rnd(own + ivec3(0, 0, 5)), rnd(own + ivec3(0, 0, 6)));
  vec2 b = floor(p * 5.0);
  vec2 e = fract(p * 5.0);
  e = e * e * (3.0 - 2.0 * e);
  ivec3 B = ivec3(b, 9);
  float drift = mix(mix(rnd(B), rnd(B + ivec3(1, 0, 0)), e.x), mix(rnd(B + ivec3(0, 1, 0)), rnd(B + ivec3(1, 1, 0)), e.x), e.y);
  float there = step(rnd(own), uClutter * 0.9 * smoothstep(0.35, 0.85, drift));
  float size = 0.09 + 0.12 * rnd(own + ivec3(0, 0, 3));
  float px = one * 58.0;
  float dot_ = there * smoothstep(size + px, size - px * 0.2, length(f)) * on;
  add(mix(uColors[1], uColors[2], 0.25), dot_ * (exp(-past * 1.5) + 0.5 * lit) * 0.85);

  add(mix(uColors[2], uColors[1], 0.15), arm * on * smoothstep(0.0, 0.02, uOpen * 1.6 - 0.6 - r));
  add(mix(uColors[1], uColors[2], 0.5), sent * seen);
  done();
}`;

// uSpots: each contact's place on the dial, seconds since it was passed, and how much it shows.
const placeSpot = `${lightKit}${kit}
uniform vec4 uSpots[${most}];
uniform float uSize;
out vec2 vAt;
out vec4 vSpot;
void main() {
  vec4 one = uSpots[gl_InstanceID];
  vec2 corner = vec2(gl_VertexID / 2, gl_VertexID % 2) * 2.0 - 1.0;
  vec2 p = one.xy * uDial.z;
  float c = cos(uDial.w), n = sin(uDial.w);
  float far = ${eye} / (${eye} - p.y * n);
  vec2 s = uDial.xy + vec2(p.x, p.y * c) * far;
  float dot_ = uSize * 0.0075 * far;
  float grow = dot_ * 9.0;
  vAt = corner * 9.0;
  vSpot = vec4(one.z, one.w, dot_ * uResolution.y, uLine * uPx);
  // Each lies on the dial, so it leans back with it.
  s += corner * grow * vec2(1, mix(1.0, c, 0.75));
  float W = uResolution.x / uResolution.y;
  gl_Position = vec4(s.x / W * 2.0 - 1.0, 1.0 - s.y * 2.0, 0, 1);
}`;
const paintSpot = `${lightFragment}${scanInk}
in vec2 vAt;
in vec4 vSpot;
void main() {
  float r = length(vAt);
  float px = 1.0 / max(vSpot.z, 0.5);
  float age = vSpot.x;
  float fresh = exp(-age * 1.35);
  float core = smoothstep(1.0 + px, 1.0 - px, r);
  add(mix(uColors[1], uColors[2], 0.25 + 0.75 * fresh), core * (0.4 + 0.8 * fresh));
  add(uColors[1], exp(-r * 0.75) * fresh * 0.6);
  // One thin ring grows from it and is gone within 1.6 s.
  float t = clamp(age / 1.6, 0.0, 1.0);
  float ring = clamp(0.5 * max(vSpot.w, 1.0) + 0.5 - abs(r - 1.5 - 6.8 * sqrt(t)) / px, 0.0, 1.0);
  add(mix(uColors[2], uColors[1], min(t * 2.0, 1.0)), ring * (1.0 - t) * (1.0 - t) * 0.95);
  uSum *= vSpot.y;
  uAll *= vSpot.y;
  if (uDark > 0.5) o = vec4(uSum, 0);
  else done();
}`;

const paintRound = (gl: WebGL2RenderingContext) => {
  const base = shaderProgram(gl, dial);
  const spots = shaderProgram(gl, paintSpot, placeSpot);
  if (!base || !spots) return undefined;
  return {
    colors: scanColors,
    paint({ now, scene, use, cover, sheet }: LightFrame<ScanSweepLook>) {
      const { settings: look, palette, width, height, still } = scene;
      const wide = width / height;
      const way = heading(look);
      const tilt = (look.tilt * Math.PI) / 180;
      const radius = look.scale * full * Math.min(1, wide);
      const [cx, cy] = [look.centerX * wide, look.centerY];
      const arm = now.time * (Math.PI / 2) - 0.9;
      const onDial = (x: number, y: number): [number, number] => {
        const [sx, sy] = [x - cx, y - cy];
        const deep = Math.max(0.05, Math.cos(tilt) * eye + sy * Math.sin(tilt));
        const py = (sy * eye) / deep;
        return [(sx * (eye - py * Math.sin(tilt))) / eye / radius, py / radius];
      };
      /** Seconds since the arm or a ring passed a place. */
      const since = ([x, y]: readonly [number, number]) => {
        if (look.mode === "pulse") {
          const lane = (Math.hypot(x, y) / outer) * pulses - now.time / beat;
          return (Math.ceil(lane) - lane) * beat;
        }
        const turn = Math.PI * 2;
        const behind = (way * (arm - Math.atan2(y, x))) % turn;
        return ((behind + turn) % turn) / (Math.PI / 2);
      };
      const moving = (i: number, time: number): [number, number] => {
        const t = time * (0.05 + 0.05 * scatter(i, 3)) * (scatter(i, 4) > 0.5 ? 1 : -1);
        const far = 0.3 + 0.58 * scatter(i, 1) + 0.07 * Math.sin(t * 2.3 + i);
        const angle = i * 2.4 + scatter(i, 2) + t;
        return [Math.cos(angle) * far, Math.sin(angle) * far];
      };
      const all: number[][] = [];
      for (let i = 0; i < look.contacts; i++) {
        // It is drawn where the arm last found it, so it steps on with every pass.
        const found = moving(i, now.time - way * since(moving(i, now.time)));
        all.push([...found, since(found), 1]);
      }
      for (const { x, y } of look.points.slice(0, most - 17)) {
        const place = onDial((x / 100) * wide, y / 100);
        all.push([...place, since(place), 1]);
      }
      const hand = onDial(now.x, now.y);
      if (now.near > 0.01)
        all.push([...hand, since(hand), now.near * Math.min(1, look.pointerPull)]);
      const open = still || !look.entrance ? 1 : Math.min(1, now.age / opens);
      const shared = {
        uDial: [cx, cy, radius, tilt],
        uArm: [arm % (Math.PI * 2), way, look.mode === "pulse" ? 1 : 0],
        uOpen: open,
        uLine: look.lineWidth,
        uTrailing: look.trail,
      };
      use(base, {
        ...shared,
        uGrid: [look.rings, look.spokes, look.ticks ? 1 : 0, look.gridOpacity],
        uClutter: look.clutter,
      });
      cover(sheet);
      if (all.length === 0) return;
      use(spots, {
        ...shared,
        uSpots: Array.from({ length: most }, (_, i) => all[i] ?? [0, 0, 9, 0]).flatMap(
          ([x = 0, y = 0, age = 9, shown = 0]) => [x, y, age, shown * Math.max(0, open * 3 - 2)],
        ),
        uSize: look.pointSize,
      });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, palette.dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, all.length);
    },
    release() {
      base.release();
      spots.release();
    },
  };
};

/** Draws the round style, or nothing without WebGL2. */
export const createRound = (canvas: HTMLCanvasElement) =>
  lightPainter<ScanSweepLook>(canvas, paintRound, { rest: 21.3, wave: 2.6 });
