// Hair-thin streaks that fall from the top and curve outward toward the viewer, like rain inside a
// dome. Each ends in a hot point.
import { type CorridorStyle, corridorPainter, hue, pressed } from "./light-corridor.engine";

// uForm: width, length, density, zoom. uMore: head glow, twinkle, depth, lens. uRush: how far a
// press has stretched them, 1 for the points.
const vertex = `uniform vec4 uForm, uMore;
uniform vec2 uRush;
float k() { return 2.35 * uForm.w; }
// Every streak runs along a line that is upright at the top and opens out further down.
vec2 lane(float u, float y) { return vec2(0.5 * wide() + u * cosh(k() * max(y, 0.0)), y); }
void main() {
  float at_ = float(corner() / 2) / uSteps;
  float period = 2.6 + 1.6 * own(1);
  float life = uTime / period + own(2);
  float lap = floor(life), f = life - lap;
  // The halfway points of their falls are spread evenly, and again at random each time round.
  float n = float(strip()) + 0.5;
  vec2 spot = fract(vec2(n * 0.7548777, n * 0.5698403) + vec2(rnd(ivec3(strip(), int(lap), 3)), rnd(ivec3(strip(), int(lap), 4))) * 0.12);
  float x = spot.x * 2.0 - 1.0;
  x = sign(x) * pow(abs(x), uForm.z) * 0.54 * wide();
  float y = mix(-0.02, 1.08, spot.y);
  float u = x / cosh(k() * y);
  float big = mix(1.0, 0.45 + 1.4 * own(5) * own(5), uMore.z) * (0.65 + 0.6 * y);
  float outward = abs(x) / (0.5 * wide());
  float m = u * k() * sinh(k() * y);
  float steep = 1.0 / sqrt(1.0 + m * m);
  float go = (0.16 + 0.34 * y) * (1.0 + 2.5 * uRush.x);
  float head = y + (f - 0.5) * go * mix(1.0, steep, 0.6);
  float long_ = uForm.y * uScale * (0.06 + 0.1 * y + 0.34 * outward * (0.35 + y)) * mix(1.0, big, 0.6);
  long_ *= 1.0 + 5.0 * uRush.x;
  float foot = head - long_ * at_ * steep;
  if (uRush.y > 0.5) foot = head;
  vec2 p = lane(u, foot);
  p.y = foot;
  vec2 next = lane(u, foot + 0.01);
  float shown = smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.8, f);
  shown *= 1.0 - uMore.y * (0.4 + 0.4 * sin(uTime * 2.2 + own(6) * TAU));
  // The pointer is a lens: it pushes them out from under it and lights them.
  vec2 d = p - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach * 1.6)) * min(uPointer.z, 1.6);
  p += d * near * uMore.w * 1.1;
  next += (next - uPointer.xy) * near * uMore.w * 1.1;
  float light = shown * (1.0 + 1.6 * near);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 e = p - uWaves[i].xy;
    float ring = bell((length(e) - uWaves[i].z * 0.9) / 0.1) * kept(i) * exp(-uWaves[i].z * 0.9);
    light += 1.6 * ring * shown;
    vec2 push = e / max(length(e), 0.02) * ring * 0.03;
    p += push;
    next += push;
  }
  // It opens as the rain comes down.
  light *= smoothstep(0.0, 0.2, uOpen * 1.4 - foot * 1.1);
  vec3 c = ramp(fract(own(7) * 0.999));
  float w = 0.5 * uForm.x * uScale * uPx * big;
  if (uRush.y > 0.5) {
    float end = float(corner() / 2) * 2.0 - 1.0;
    vInk = vec4(c, light * (0.6 + 1.4 * uMore.x));
    vHot = vec3(1, 0.22 + 0.4 * uMore.x, 0);
    lay(p, next, 1.05 * w + 0.35 * uPx, (1.0 + 4.0 * uMore.x) * uPx * uScale * big, end);
  } else {
    float left = max(1.0 - at_, 0.0);
    float tail = pow(left, 1.4);
    vInk = vec4(c, light * tail * (1.3 + 0.5 * uRush.x));
    vHot = vec3(0.75 * pow(left, 4.0), 0, 0);
    lay(p, next, w * (0.35 + 0.65 * tail), 0.0, 0.0);
  }
}`;

const under = `uniform vec4 uSky;
void main() {
  vec2 p = at();
  float x = (p.x / wide() - 0.5) * 1.5;
  float light = uSky.a * uOpen * exp(-x * x * 2.0) * (0.34 * exp(-p.y * 9.0) + 0.12 * exp(-p.y * 3.4));
  lit(uSky.rgb, light, 0.25 * exp(-p.y * 22.0));
}`;

const fall = (): CorridorStyle => {
  const rush = pressed();
  let held = 0;
  return {
    vertex,
    under,
    hasUnder: (look) => look.skyGlow > 0,
    extra: (look) => [look.skyColor],
    holds: (look) => look.holdToRush,
    uniforms(frame) {
      const look = frame.scene.settings;
      held = rush(frame, 2.2);
      return {
        uForm: [look.streakWidth, look.streakLength, look.density, look.zoom],
        uMore: [look.headGlow, look.twinkle, look.depth, look.lens],
        uSky: [...hue(frame, 1), look.skyGlow],
        uRush: [held, 0],
      };
    },
    strips({ scene: { settings: look, coarse } }, draw) {
      const many = Math.round(look.count * 1.25 * (coarse ? 0.6 : 1));
      // Stretched, they need more steps to stay round.
      draw(held > 0.02 ? 48 : 20, many);
      draw(1, many, { uRush: [held, 1] });
    },
  };
};

/** Draws the fall style, or nothing without WebGL2. */
export const createFall = (canvas: HTMLCanvasElement) => corridorPainter(fall())(canvas);
