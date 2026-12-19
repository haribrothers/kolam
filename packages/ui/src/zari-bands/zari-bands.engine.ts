// Draws the bands with WebGL2. Each pixel finds its band, the slope of the cloth there and what a
// lamp and a window above it would look like in so glossy a surface.
import {
  type BackgroundPainter,
  cardPace,
  shaderKit,
  shaderPainter,
  smooth,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { ZariBandsLook } from "./styles";

// uBand: width, gap and angle of the bands, and how far they tip. uRipple: length, depth, crispness,
// seed. uLight: sheen, back light, glow, grain. uFinish: opacity, edge fade, the entrance 0 to 1,
// and how strongly the pointer is answered. Lengths are in CSS pixels.
const fragmentShader = `${shaderKit}
uniform vec4 uBand, uRipple, uLight, uFinish;
// The slope of band i at v ripples along it and x across it, -0.5 to 0.5, and its height.
vec2 clothAt(float i, float v, float x) {
  float r = hash(vec2(i + 31.7, uRipple.w + 5.3));
  float own = hash(vec2(i + 77.1, uRipple.w + 1.9));
  float t = uTime * (0.32 + 0.3 * own);
  // The folds lean one way and then the other across the band, as a hanging strip twists.
  float lean = x * (0.9 + 1.5 * sin(v * 0.9 + r * 20.0 + t * 0.5));
  float a = TAU * (v * (0.82 + 0.4 * own) + r * 7.0) + lean + t;
  float b = a * 0.43 + r * 11.0 - t * 0.6;
  float c = a * 1.93 + 2.0 * sin(b) + own * 9.0;
  float swell = 0.62 + 0.38 * sin(a * 0.31 + own * 17.0);
  return vec2(cos(a + 0.7 * sin(b)) * swell + 0.42 * cos(b) + 0.2 * cos(c),
    sin(a + 0.7 * sin(b)) * swell + 0.9 * sin(b));
}
// A lamp with a hard side and a soft one, as the reflection of a long window has.
float lamp(float at, float hard, float soft) {
  float d = at < 0.0 ? at / hard : at / soft;
  return exp(-d * d);
}
void main() {
  vec2 p = place();
  float wide = uResolution.x / uResolution.y;
  float high = uResolution.y / uPx;
  mat2 turn = turned(uBand.z);
  vec2 mid = vec2(0.5 * wide, 0.5);
  vec2 m = turn * (p - mid) * high;
  vec2 hand = turn * (uPointer.xy - mid) * high;
  float pitch = uBand.x + uBand.y;
  float i = floor(m.y / pitch + 0.5);
  float x = m.y / pitch - i;
  // Into the band itself: -0.5 to 0.5 over the cloth, more in the gap beside it.
  x *= pitch / uBand.x;
  float px = 1.0 / (uBand.x * uPx);
  float cloth = uBand.y > 0.0 ? 1.0 - smoothstep(0.5 - px, 0.5 + px, abs(x)) : 1.0;
  float v = m.x / uRipple.x;
  float reach = length(vec2(wide, 1.0)) * high * 0.5;
  // The light wanders along the bands by itself, and goes to the pointer while there is one.
  float near = uPointer.z * uFinish.w;
  float wander = reach * 0.42 * sin(uTime * 0.13 + 0.6);
  float lit = mix(wander, hand.x, clamp(near, 0.0, 1.0));
  vec2 surface = clothAt(i, v, x);
  // A band bulges a little, and tips by its own amount.
  float own = hash(vec2(i + 9.3, uRipple.w + 2.2)) * 2.0 - 1.0;
  float roll = x * 1.1 + uBand.w * (own * 1.6 + 0.5 * sin(uTime * 0.4 + own * 9.0));
  float slope = surface.x * uRipple.y * 0.62 + x * 0.22 + roll * uBand.w * 0.35;
  float at = 2.0 * atan(slope) - 0.5 + (m.x - lit) / reach * 0.75;
  float crisp = uRipple.z;
  float hard = mix(0.62, 0.05, crisp);
  float soft = mix(1.0, 0.26, crisp);
  float key = lamp(at, hard, soft);
  float edge = lamp(at + 0.02, hard * 0.5, 0.1);
  float window = lamp(at + 1.75, 0.5 * soft, hard);
  // Light falls off away from where it stands, along the bands and, more softly, across them.
  vec2 away = vec2(m.x - lit, (m.y - mix(reach * 0.12, hand.y, clamp(near, 0.0, 1.0)))) / reach;
  float pool = 0.14 + 1.06 * exp(-dot(away * away, vec2(2.3, 1.5)));
  float hot = near * exp(-dot(m - hand, m - hand) / (high * high * 0.07));
  float face = exp(-roll * roll * 0.9);
  float tone = (key * (0.62 + 0.3 * surface.y) + edge * 0.45 * crisp + window * 0.2) * face;
  tone += uLight.z * 0.2 * exp(-at * at * 0.9) * face;
  tone += 0.035 * (1.0 + surface.x);
  // The thread: fine lines along the band that catch the light a little unevenly.
  float thread = noise(vec2(m.x * 0.035, m.y * 0.9)) - 0.5;
  tone *= 1.0 + 0.2 * thread * smoothstep(0.0, 0.4, tone);
  // Each band lies over the edge of the next, which is in its shade where it dips lower.
  float above = clothAt(i + 1.0, v, -0.5).y - clothAt(i, v, 0.5).y;
  float shade = exp(-max(0.5 - x, 0.0) * uBand.x / (7.0 + 9.0 * clamp(above, 0.0, 2.0)));
  tone *= 1.0 - 0.88 * shade * (uBand.y > 0.0 ? 0.5 : 1.0);
  // Its own near edge is a thin lip that catches the light.
  float lip = smoothstep(2.4, 0.6, (x + 0.5) * uBand.x);
  tone += lip * (0.1 + 0.4 * key + 0.25 * window) * pool;
  // It rises out of that shade over a pixel and a half, so the edge has no steps.
  tone *= smoothstep(-0.5 - px, -0.5 + 2.0 * px, x);
  // It comes in as one sweep across the bands.
  float front = (uFinish.z * 1.5 - 0.25) * 2.0 * reach - reach;
  float behind = m.y * 0.8 + m.x * 0.6;
  float arrived = smoothstep(0.0, 0.5 * reach, front - behind);
  float sweep = exp(-pow((front - behind) / (0.22 * reach), 2.0)) * step(uFinish.z, 0.999);
  tone *= uLight.x * pool * (1.0 + 1.1 * hot) * arrived + sweep * 0.9;
  // The second colour comes from behind: round the folds that turn away, and through the gaps.
  float turned = smoothstep(0.15, 1.5, abs(at + 0.9)) * (0.4 + 0.6 * surface.y * surface.y);
  float far = 0.35 + 0.9 * exp(-dot(away + vec2(0.55, -0.2), away + vec2(0.55, -0.2)) * 1.6);
  float back = uLight.y * far * (0.95 * turned * (1.0 - 0.75 * shade) + 0.5 * lip) * arrived;
  back = mix(uLight.y * far * 1.5 * arrived, back, cloth);
  tone *= cloth;
  float speck = hash(gl_FragCoord.xy + floor(uTime * 12.0) * 7.3) - 0.5;
  float grain = 1.0 + speck * uLight.w * 0.9;
  tone = max(0.0, tone * grain + speck * uLight.w * 0.035);
  back = max(0.0, back * grain);
  vec2 rim = min(p, vec2(wide, 1.0) - p);
  float strength = uFinish.x * mix(1.0, smoothstep(0.0, 0.6 * uFinish.y + 1e-4, min(rim.x, rim.y)), step(0.001, uFinish.y));
  vec3 hue;
  float alpha;
  if (uDark > 0.5) {
    // Light on black cloth: brightest where it is nearly white.
    tone = 1.0 - exp(-tone * (0.62 + 0.85 * tone));
    // Behind words the light is dimmed at its source, so the metal deepens and keeps its colour.
    float dim = 1.0 - 0.68 * quietHere();
    tone *= dim;
    back *= dim;
    hue = mix(uColors[0] * tone * 1.12, vec3(1), 0.6 * smoothstep(0.7, 1.05, tone)) + uColors[1] * back;
    alpha = mix(clamp(back, 0.0, 1.0), 1.0, cloth);
    hue /= max(mix(alpha, 1.0, cloth), 1e-3);
  } else {
    // On paper the highlights are printed instead, in soft ink.
    tone = 1.0 - exp(-tone * (0.6 + 0.75 * tone));
    back = min(back * 0.9, 1.0) * (1.0 - tone);
    alpha = tone + back;
    hue = (uColors[0] * tone + uColors[1] * back) / max(alpha, 1e-3);
  }
  show(hue, alpha * strength);
}`;

/** Seconds the light takes to sweep in. */
const sweepSeconds = 1.5;

/** Draws the bands, or nothing without WebGL2. */
export const createZariBands = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<ZariBandsLook> | undefined => {
  const pace = cardPace<ZariBandsLook>(canvas);
  let age = 0;
  const painter = shaderPainter<ZariBandsLook>(canvas, fragmentShader, {
    detail: pace.share,
    colors: ({ color, color2 }) => [color, color2].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: ({ settings: s, still }) => ({
      uBand: [s.bandWidth, s.gap, (-s.angle * Math.PI) / 180, s.turn],
      uRipple: [s.rippleLength, s.rippleDepth, s.crispness, s.seed],
      uLight: [s.sheen, s.backLight, s.glow, s.grain],
      uFinish: [
        s.opacity,
        s.edgeFade,
        still || !s.entrance ? 1 : smooth(age / sweepSeconds),
        s.followPointer ? s.pointerPull : 0,
      ],
    }),
  });
  if (!painter) return undefined;
  return {
    ...painter,
    ready: (settings) => pace.ready(settings, painter.draw),
    advance(seconds, scene) {
      pace.feel(seconds);
      age += seconds;
      painter.advance(seconds, scene);
    },
    save: () => ({ ...(painter.save() as object), swept: age }),
    restore(saved, scene) {
      age = (saved as { swept?: number }).swept ?? age;
      painter.restore(saved, scene);
    },
  };
};
