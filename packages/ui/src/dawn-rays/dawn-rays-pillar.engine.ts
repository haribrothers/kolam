// One leaning pillar of light. Seen across, it is a glass cylinder: a handful of thin strands wind
// round its axis, so they cross, join and part as it turns, white-hot where they face the eye and
// dimmer behind, with soft coloured light between them and a wide glow round it all. The light pass
// adds the glow, the grain and the entrance.
import { shaderProgram } from "../../lib/background/background";
import {
  type LightFrame,
  type LightLook,
  lightFragment,
  lightPainter,
  noiseKit,
  waveCount,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { DawnRaysLook } from "./styles";

type Look = DawnRaysLook & LightLook;

// uColumn: the axis's place halfway down, the half width, the lean and the half length, all in box
// heights. uStrand: the twist, the detail, how far it has turned and how far the strands have
// streamed. uOpen: how far up it is lit and how wide it has opened. A click's surge rises up it
// and softens away; the oldest of three fades before a fourth takes its place.
// The strands are worked out only where the pillar is, as most of the box lies outside it.
const pillar = `${lightFragment}${noiseKit}
uniform vec4 uColumn, uStrand;
uniform vec2 uOpen;
void main() {
  vec2 p = at();
  float c = cos(uColumn.z), s = sin(uColumn.z);
  vec2 d = p - vec2(uColumn.x, 0.5);
  float along = d.x * s + d.y * c, w = max(uColumn.y * uOpen.y, 1e-4);
  float x = (d.x * c - d.y * s) / w;
  float count = 3.0 + floor(uStrand.y * 6.0), hot = 0.0, glass = 0.0, threads = 0.0, px = 1.0 / uResolution.y;
  for (float k = 0.0; k < 9.0; k++) {
    if (k >= count || abs(x) > 1.5) break;
    float phase = k * TAU / count + uStrand.z;
    float turns = (2.0 + 5.0 * uStrand.x) * (0.75 + 0.5 * fract(k * 0.618));
    float a = along * turns + phase;
    float wobble = 0.16 * sin(along * 5.3 + k * 2.1 + uTime * 0.5) + 0.07 * sin(along * 11.0 - k + uTime * 0.8);
    float facing = cos(a);
    float off = abs(x - sin(a) * 0.72 - wobble) * w;
    float thin = px * (1.1 + 0.9 * facing) + 0.0012;
    float stream = 0.5 + 0.5 * pow(0.5 + 0.5 * sin(along * 13.0 - uStrand.w * 6.0 + k * 1.7), 3.0);
    hot += exp(-off * off / (thin * thin)) * (0.5 + 0.5 * facing) * stream;
    glass += exp(-off / (w * 0.16)) * (0.55 + 0.45 * facing) * 0.8 / count;
  }
  if (abs(x) < 1.5) {
    float n = soft(vec2(x * 5.0 + uStrand.z * 1.5, along * 1.8 - uStrand.w), 1);
    threads = uStrand.y * pow(1.0 - abs(n * 2.0 - 1.0), 8.0) * 0.4;
  }
  float inside = smoothstep(1.5, 0.95, abs(x));
  float body = exp(-x * x * 1.4), halo = exp(-x * x * 0.4) * 0.1;
  vec3 hue = ramp(clamp(0.5 + along * 0.75, 0.0, 1.0));
  float surge = 0.0;
  for (int i = 0; i < ${waveCount}; i++) {
    vec3 wave = uWaves[i];
    if (wave.z <= 0.0) continue;
    float power = 1.0 - smoothstep(0.0, 2.4, wave.z);
    if (i == 0 && uWaves[${waveCount - 1}].z > 0.0) power *= smoothstep(0.48, 0.0, uWaves[${waveCount - 1}].z);
    float y = p.y - (1.15 - wave.z * 0.75);
    surge += exp(-y * y / 0.02) * power;
  }
  float ends = smoothstep(uColumn.w, uColumn.w - 0.2, abs(along));
  float lit = smoothstep(-0.05, 0.12, p.y - 1.0 + uOpen.x * 1.2);
  vec3 c3 = hue * (body * 0.45 + halo + (glass + threads) * inside) + mix(hue, vec3(1), 0.8) * hot * inside;
  c3 *= (1.0 + surge * 0.55 * (body + 0.25)) * ends * lit;
  // Bright but never a flat white block: the light rolls off softly as it builds up.
  c3 = c3 / (1.0 + 0.35 * c3);
  float most = max(c3.r, max(c3.g, c3.b));
  if (uDark > 0.5) o = vec4(c3, 1);
  else {
    // Ink on a light ground, deepest where the light would be white.
    float a3 = 1.0 - exp(-2.2 * most);
    o = vec4(hue * mix(1.0, 0.45, clamp(hot * inside, 0.0, 1.0)) * a3, a3);
  }
}`;

const paintPillar = (gl: WebGL2RenderingContext) => {
  const program = shaderProgram(gl, pillar);
  if (!program) return undefined;
  // How far it leans toward the pointer and has turned, and how far the strands have streamed.
  let [lean, spin, flow] = [0, 0, 0];
  return {
    // With one colour the whole pillar is that colour; with two it runs from the second at its foot.
    colors: ({ color, color2, colors }: Look) =>
      [color, colors > 1 ? color2 : color].map(tokenColor),
    paint({ now, scene, seconds, use, cover, sheet }: LightFrame<Look>) {
      const { settings: look, width, height, still } = scene;
      const wide = width / height;
      const base = (look.angle * Math.PI) / 180;
      const near = still ? 0 : now.near;
      // Toward the pointer: the top swings its way, and the turning follows it round.
      const goal =
        Math.max(-0.5, Math.min(0.5, (now.x - wide / 2) * 0.9)) * look.pointerPull * near;
      const time = Math.min(seconds, 0.1);
      lean += (goal - lean) * (1 - Math.exp(-time * 2.5));
      spin += time * look.speed * (0.6 * look.turn + lean * 1.5);
      flow += time * look.speed * look.flow;
      const angle = base + (still ? 0 : lean);
      const open = still || !look.entrance ? 1 : Math.min(1, now.age / 1.6);
      const half = (look.pillarHeight * 0.62) / Math.max(0.3, Math.cos(angle));
      use(program, {
        uColumn: [wide / 2, (look.pillarWidth * wide) / 2, -angle, half + 0.1],
        uStrand: [look.twist, look.detail, still ? 0.8 : spin, still ? 0.4 : flow],
        uOpen: [open, 0.25 + 0.75 * Math.min(1, open * 1.3) ** 2],
      });
      cover(sheet);
    },
    release: program.release,
  };
};

/** Draws the pillar, or nothing without WebGL2. */
export const createPillar = (canvas: HTMLCanvasElement) => {
  const painter = lightPainter<Look>(canvas, paintPillar, { rest: 18, gap: 0.5, floor: 0.75 });
  if (!painter) return undefined;
  // The rays' own names for what the light pass calls them.
  const lit = (look: DawnRaysLook): Look => ({
    ...look,
    opacity: 1,
    brightness: look.strength,
    glow: look.bloom * 0.6,
    clickEffect: look.clickPulse,
    entrance: look.fadeIn,
  });
  const scene = <T extends { settings: DawnRaysLook }>(one: T) => ({
    ...one,
    settings: lit(one.settings),
  });
  return {
    ...painter,
    colors: (look: DawnRaysLook) => painter.colors(lit(look)),
    detail: (look: DawnRaysLook) =>
      typeof painter.detail === "function" ? painter.detail(lit(look)) : 1,
    ready: async (look?: DawnRaysLook) => (look ? painter.ready?.(lit(look)) : undefined),
    prepare: (one: Parameters<NonNullable<typeof painter.prepare>>[0]) =>
      painter.prepare?.(scene(one)),
    advance: (seconds: number, one: Parameters<typeof painter.advance>[1]) =>
      painter.advance(seconds, scene(one)),
    draw: (one: Parameters<typeof painter.draw>[0]) => painter.draw(scene(one)),
    press: (x: number, y: number, one: Parameters<typeof painter.draw>[0]) =>
      painter.press?.(x, y, scene(one)) ?? false,
    act: (name: string, one: Parameters<typeof painter.draw>[0]) => painter.act?.(name, scene(one)),
    restore: (saved: unknown, one: Parameters<typeof painter.draw>[0]) =>
      painter.restore(saved, scene(one)),
  };
};
