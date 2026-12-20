// Streaks of light that fall from the top and bend outward toward the viewer, like water running
// over a dome. Each has a near white point and a long tail of colour.
import { type CorridorStyle, corridorPainter, hue, pressed } from "./light-corridor.engine";

// uForm: width, length, density, zoom. uMore: head glow, twinkle, depth, lens. uRush: how far a
// press has stretched them, 1 for the points.
const vertex = `uniform vec4 uForm, uMore;
uniform vec2 uRush;
// Every streak runs along a line that is upright in the upper half and opens out further down.
float bow(float y) { float t = max(y - 0.4, 0.0) / 0.68; return 1.0 + 2.6 * uForm.w * t * t; }
vec2 lane(float u, float y) { return vec2(0.5 * wide() + u * bow(y), y); }
void main() {
  float at_ = float(corner() / 2) / uSteps;
  float period = 2.4 + 1.4 * own(1);
  float life = uTime / period + own(2);
  float lap = floor(life), f = life - lap;
  // The halfway points of their falls are spread evenly, and again at random each time round.
  float n = float(strip()) + 0.5;
  vec2 spot = fract(vec2(n * 0.7548777, n * 0.5698403) + vec2(rnd(ivec3(strip(), int(lap), 3)), rnd(ivec3(strip(), int(lap), 4))) * 0.05);
  float x = spot.x * 2.0 - 1.0;
  x = sign(x) * pow(abs(x), uForm.z) * 0.54 * wide();
  // Some of it goes on below the box, so that tails still cross its lower edge.
  float y = mix(0.02, 1.2, spot.y);
  float u = x / bow(y);
  float big = mix(1.0, 0.75 + 0.75 * own(5) * own(5), uMore.z);
  float m = u * (bow(y) - bow(y - 0.02)) / 0.02;
  float steep = 1.0 / sqrt(1.0 + m * m);
  float head = y + (f - 0.5) * (0.2 + 0.36 * y) * (1.0 + 2.0 * uRush.x) * mix(1.0, steep, 0.6);
  // Nearer ones, further down, are longer and thicker.
  float long_ = uForm.y * uScale * (0.14 + 0.1 * min(y, 1.0)) * (0.8 + 0.4 * own(8)) * mix(1.0, big, 0.5);
  long_ *= 1.0 + 2.6 * uRush.x;
  float foot = head - long_ * at_ * steep;
  if (uRush.y > 0.5) foot = head;
  vec2 p = lane(u, foot);
  vec2 next = lane(u, foot + 0.01);
  float shown = smoothstep(0.0, 0.2, f) * smoothstep(1.0, 0.84, f);
  shown *= 1.0 - uMore.y * (0.3 + 0.3 * sin(uTime * 2.2 + own(6) * TAU));
  // They part round the pointer, as round a stone, and light up beside it.
  vec2 d = p - uPointer.xy;
  float far = max(length(d), 1e-3);
  float near = exp(-far * far / (uReach * uReach * 0.7)) * min(uPointer.z, 1.0);
  // Mostly sideways, or those that come straight down at it would only be held back.
  vec2 aside = vec2(d.x, 0.3 * d.y);
  vec2 push = aside / max(length(aside), 0.012) * near * uMore.w * uReach * 0.9;
  float flare = 1.3 * near;
  // A ring goes out from a click. The streaks it passes flare up and are pushed aside.
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 e = p - uWaves[i].xy;
    float off = length(e);
    float ring = bell((off - uWaves[i].z * 0.75) / 0.09) * kept(i) * exp(-uWaves[i].z * 0.7);
    flare += 1.9 * ring;
    push += e / max(off, 0.02) * ring * 0.045;
  }
  p += push;
  next += push;
  // They are in mid fall from the start, and come up out of the dark.
  float light = shown * (1.0 + flare) * uOpen;
  vec3 c = ramp(fract(own(7) * 0.999));
  float w = 0.5 * uForm.x * uScale * uPx * (1.5 + 1.4 * clamp(y, 0.0, 1.0)) * big * (1.0 + 0.3 * min(flare, 2.0));
  if (uRush.y > 0.5) {
    float end = float(corner() / 2) * 2.0 - 1.0;
    vInk = vec4(c, light * (0.9 + 1.2 * uMore.x));
    vHot = vec3(1.0, (uDark > 0.5 ? 0.14 + 0.34 * uMore.x : 0.08 + 0.2 * uMore.x) / (1.0 + 0.5 * flare), 0);
    lay(p, next, 1.3 * w + 0.15 * uPx, (1.0 + 1.5 * uMore.x) * (1.2 * w + 1.8 * uPx), end);
  } else {
    float left = max(1.0 - at_, 0.0);
    float tail = pow(left, 1.1);
    vInk = vec4(c, light * tail * 1.6);
    // Its lower third is nearly white, and the rest its colour.
    vHot = vec3(min(0.92 * smoothstep(0.42, 0.12, at_) + 0.3 * flare * left, 0.95), 0, 0);
    lay(p, next, w * (0.45 + 0.55 * smoothstep(0.0, 0.7, left)), 0.0, 0.0);
  }
}`;

// The glow at the top, and a soft ring where a click is going out.
const under = `uniform vec4 uSky;
void main() {
  vec2 p = at();
  float x = (p.x / wide() - 0.5) * 1.5;
  float light = uSky.a * uOpen * exp(-x * x * 2.0) * (0.34 * exp(-p.y * 9.0) + 0.12 * exp(-p.y * 3.4));
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float z = uWaves[i].z;
    float keep = i == 0 ? smoothstep(0.34, 0.0, uWaves[2].z) : 1.0;
    light += 0.16 * bell((distance(p, uWaves[i].xy) - z * 0.75) / 0.05) * smoothstep(0.0, 0.34, z) * keep * exp(-z);
  }
  lit(uSky.rgb, light, 0.25 * exp(-p.y * 22.0));
}`;

const fall = (): CorridorStyle => {
  const rush = pressed();
  let held = 0;
  return {
    opens: 0.9,
    vertex,
    under,
    hasUnder: (look) => look.skyGlow > 0,
    extra: (look) => [look.skyColor],
    holds: (look) => look.holdToRush,
    uniforms(frame) {
      const { settings: look, palette } = frame.scene;
      held = rush(frame, 2.2);
      return {
        uForm: [look.streakWidth, look.streakLength, look.density, look.zoom],
        uMore: [look.headGlow, look.twinkle, look.depth, look.lens],
        uSky: [...hue(frame, 1), look.skyGlow],
        uRush: [held, 0],
        // On a light page the points are close to the darkest ink there is.
        uHot: palette.dark ? [1, 1, 1, 0] : [...palette.text.map((value) => value / 255), 0.75],
      };
    },
    strips({ scene: { settings: look, coarse } }, draw) {
      const many = Math.round(look.count * 2.1 * (coarse ? 0.6 : 1));
      // Stretched, they need more steps to stay round.
      draw(held > 0.02 ? 48 : 22, many);
      draw(1, many, { uRush: [held, 1] });
    },
  };
};

/** Draws the fall style, or nothing without WebGL2. */
export const createFall = (canvas: HTMLCanvasElement) => corridorPainter(fall())(canvas);
