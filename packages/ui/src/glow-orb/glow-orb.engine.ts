// Draws the orb with WebGL2. The painter eases the state, the level and the turn, so a change
// never jumps; the shader works the rest out from them.
import {
  type BackgroundPainter,
  type BackgroundScene,
  shaderKit,
  shaderPainter,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { GlowOrbLook } from "./styles";

const states = ["idle", "listening", "thinking", "speaking"] as const;

// uState: how much it is idle, listening, thinking and speaking, adding up to 1.
const fragmentShader = `${shaderKit}
uniform int uStyle;
uniform vec4 uState;
uniform float uLevel, uTurn, uSize, uStrength;
void main() {
  float wide = uResolution.x / uResolution.y;
  vec2 q = place() - vec2(0.5 * wide, 0.5);
  float t = uTime;
  float voice = uState.w * (0.12 + 0.88 * uLevel);
  // Every movement of the outline is a few hundredths of the orb, slower than once a second.
  float big = 0.36 * min(wide, 1.0) * uSize
    * (1.0 + 0.035 * sin(t * 1.1) * uState.x + 0.06 * sin(t * 2.6) * uState.y - 0.06 * uState.z + 0.07 * voice);
  vec2 o = q / big;
  float far = length(o);
  float a = atan(o.y, o.x);
  float lap = voice * (0.07 * sin(a * 3.0 + t * 2.4) + 0.05 * sin(a * 5.0 - t * 3.1) + 0.035 * sin(a * 8.0 + t * 4.0));
  float soft = 0.02 * sin(a * 2.0 + t * 0.7) + 0.015 * sin(a * 3.0 - t * 0.9);
  float edge = 1.0 + lap + soft * (uStyle == 1 ? 0.3 : 1.0);
  float r = far / edge;
  float px = 1.5 / (uResolution.y * big);
  // The colours inside, wound up toward the middle while it thinks.
  vec2 in_ = turned(uTurn + uState.z * 3.2 * max(0.0, 1.0 - r)) * o;
  vec2 push = vec2(clouds(in_ * 1.3 + t * 0.12), clouds(in_ * 1.3 + 5.3 - t * 0.1)) - 0.5;
  float flow = clouds(in_ * 1.1 + push * 2.2 + 3.0);
  vec3 hue = mix(uColors[0], uColors[1], smoothstep(0.42, 0.68, flow + 0.12 * (1.0 - r)));
  hue = mix(hue, uColors[2], smoothstep(0.5, 0.24, flow));
  float alpha;
  if (uStyle == 0) {
    // Past its edge only the orb's own colour carries on.
    hue = mix(hue, uColors[0], smoothstep(0.8, 1.25, r));
    float body = smoothstep(1.12, 0.45, r);
    float halo = 0.5 * exp(-max(r - 0.75, 0.0) * 3.4);
    hue = mix(hue, mix(uColors[1], vec3(1), 0.5 * uDark), 0.55 * smoothstep(0.75, 0.0, r));
    alpha = max(body, halo) * (0.85 + 0.3 * flow);
  } else if (uStyle == 1) {
    // A ball: thick at the rim, clear in the middle, with a window's light on its shoulder.
    float inside = smoothstep(1.0 + px, 1.0 - px, r);
    float deep = sqrt(max(0.0, 1.0 - r * r));
    float rim = pow(1.0 - deep, 2.6);
    alpha = inside * (0.3 + 0.55 * smoothstep(0.35, 0.7, flow) + 0.6 * rim);
    float window = exp(-pow(length((o - vec2(-0.36, -0.48)) * vec2(1.0, 1.7)) / 0.24, 2.0));
    float under = exp(-pow((length(o - vec2(0.12, 0.16)) - 0.72) / 0.1, 2.0)) * smoothstep(0.0, 0.9, o.x + o.y);
    hue = mix(hue, uColors[1], 0.5 * under * inside);
    hue = mix(hue, mix(vec3(1), uColors[1], 0.15), clamp(window * 0.85, 0.0, 1.0) * inside);
    alpha = max(alpha, inside * max(window * 0.9, under * 0.8));
    float halo = 0.3 * exp(-max(r - 1.0, 0.0) * 6.0) * (1.0 - inside);
    hue = mix(hue, uColors[0], 1.0 - inside);
    alpha = max(alpha, halo);
  } else {
    // Rings one inside another. They part as it listens, and thin to turning arcs as it thinks.
    alpha = 0.0;
    float thin = max(0.011, 0.9 * px);
    for (float i = 0.0; i < 6.0; i++) {
      float own = 0.42 + 0.115 * i + 0.03 * uState.y * sin(t * 2.2 - i * 0.8);
      float wave = (0.014 + 0.09 * voice) * sin(a * (2.0 + i) + t * (0.6 + 0.25 * i) * (mod(i, 2.0) < 1.0 ? 1.0 : -1.0) + i * 2.0);
      float off = abs(far - own - wave);
      float arc = 0.5 + 0.5 * cos(a - uTurn * (1.5 - 0.35 * i) - i * 1.1);
      float show_ = mix(1.0, smoothstep(0.25, 0.9, arc), uState.z * 0.92);
      float line = (smoothstep(thin * 1.6, thin * 0.5, off) + 0.22 * exp(-off / 0.035)) * show_;
      hue = mix(hue, blend(i / 3.0 + 0.06 * a / TAU), step(alpha, line));
      alpha = max(alpha, line);
    }
    alpha = max(alpha, 0.22 * exp(-far * 2.6));
  }
  // Two slow rings spread from it while it listens.
  for (float i = 0.0; i < 2.0; i++) {
    float age = fract(t * 0.28 + 0.5 * i);
    float off = abs(far - 1.04 - 0.5 * age);
    float ring = uState.y * 0.55 * (1.0 - age) * smoothstep(0.0, 0.15, age) * smoothstep(0.03 + px, 0.0, off);
    hue = mix(hue, uColors[0], step(alpha, ring));
    alpha = max(alpha, ring);
  }
  // A comet of light runs round its edge while it thinks.
  float tail = pow(0.5 + 0.5 * sin(0.5 * mod(a - uTurn * 1.6, TAU) - 0.25 * TAU), 3.0);
  float comet = uState.z * tail * (smoothstep(0.035 * tail + px, 0.0, abs(far - 1.1)) + 0.3 * exp(-abs(far - 1.1) / 0.06));
  hue = mix(hue, uColors[1], step(alpha, comet));
  alpha = max(alpha, comet);
  // It fades out before the box cuts it off.
  vec2 room = 0.5 * vec2(wide, 1.0) - abs(q);
  alpha *= smoothstep(0.0, 0.06 * min(wide, 1.0), min(room.x, room.y));
  show(hue, alpha * uStrength);
}`;

interface Mood {
  weights: number[];
  level: number;
  turn: number;
}

const only = (state: GlowOrbLook["state"]) => states.map((one) => (one === state ? 1 : 0));

/** Draws the orb, or nothing without WebGL2. */
export const createGlowOrb = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<GlowOrbLook> | undefined => {
  let mood: Mood | undefined;
  const moodOf = ({ settings }: BackgroundScene<GlowOrbLook>): Mood => {
    mood ??= { weights: only(settings.state), level: settings.level, turn: 0.6 };
    return mood;
  };
  const painter = shaderPainter<GlowOrbLook>(canvas, fragmentShader, {
    colors: ({ color, color2, color3 }) => [color, color2, color3].map(tokenColor),
    speed: ({ speed }) => speed,
    uniforms: (scene) => {
      const { settings, still } = scene;
      const now = still
        ? { weights: only(settings.state), level: settings.level, turn: 0.6 }
        : moodOf(scene);
      return {
        uStyle: ["soft", "glass", "rings"].indexOf(settings.style),
        uState: now.weights,
        uLevel: now.level,
        uTurn: now.turn,
        uSize: settings.size,
        uStrength: settings.strength,
      };
    },
  });
  if (!painter) return undefined;
  return {
    ...painter,
    advance(seconds, scene) {
      const now = moodOf(scene);
      const aim = only(scene.settings.state);
      const ease = 1 - Math.exp(-seconds * 3.2);
      now.weights = now.weights.map(
        (weight, index) => weight + ((aim[index] ?? 0) - weight) * ease,
      );
      now.level += (scene.settings.level - now.level) * (1 - Math.exp(-seconds * 9));
      now.turn += seconds * scene.settings.speed * (0.12 + 1.3 * (now.weights[2] ?? 0));
      painter.advance(seconds, scene);
    },
    save: () => ({ base: painter.save(), mood: mood && { ...mood } }),
    restore(saved, scene) {
      const { base, mood: kept } = saved as { base: unknown; mood?: Mood };
      painter.restore(base, scene);
      mood = kept && { ...kept };
    },
  };
};
