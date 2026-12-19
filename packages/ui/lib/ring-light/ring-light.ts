// Thin rings of light round an empty middle, brightest at their sides and gone at the top and the
// foot. They glow one after another. A background that shows them adds `ringLight` to its shader,
// which starts with `lightKit`, and sets `ringUniforms`.

/** How the rings look and move. Shares go from 0 to 1. */
export interface RingLook {
  motion: "pulse" | "ripple" | "breathe";
  /** How many there are, 1 to 12. */
  count: number;
  thickness: number;
  radius: number;
  spacing: number;
  expansion: number;
  taper: number;
  fringe: number;
  /** Degrees. */
  rotation: number;
  tilt: number;
  /** Turns, below 0 the other way. */
  spin: number;
  swell: number;
  pointerLight: number;
  parallax: number;
}

/**
 * `rings(q, h, near, dot1, hot)` is the light at `q`, with the pointer at `h` and `near` how much it
 * is there. Places are measured from the middle of the rings, y up, with the outermost ring at
 * about 1; `dot1` is a pixel. `hot` is how white the light is, and `uKnocks`
 * holds the ages of up to three clicks, each of which sends a bright ring outward.
 */
export const ringLight = `
uniform vec4 uRingForm, uRingMove, uRingHand;
uniform vec3 uRingTurn, uKnocks;
vec3 rings(vec2 q, vec2 h, float near, float dot1, out float hot) {
  const float LAP = 6.2831853;
  float many = uRingForm.x;
  float turn = uRingTurn.x;
  mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
  float lean = cos(uRingTurn.y);
  vec3 c = vec3(0);
  hot = 0.0;
  float beat = uRingMove.y;
  // A little pulled out near the pointer.
  float local = near * exp(-dot(q - h, q - h) * 5.0);
  for (float i = 0.0; i < 13.0; i++) {
    if (i >= many + 3.0) break;
    bool sent = i >= many;
    float f = sent ? 0.0 : many > 1.0 ? i / (many - 1.0) : 0.5;
    float age = sent ? uKnocks[int(i - many)] : 0.0;
    if (sent && age <= 0.0) continue;
    float phase = fract(beat - i / many);
    float glow = smoothstep(0.0, 0.16, phase) * pow(1.0 - phase, 1.15) * 1.25;
    float drift = phase;
    if (uRingMove.x > 1.5) {
      float swell = 0.5 + 0.5 * sin(beat * LAP - f * 1.4);
      glow = 0.3 + 0.7 * swell;
      drift = swell;
    } else if (uRingMove.x > 0.5) {
      // Each runs the whole way outward and comes in again in the middle.
      f = phase;
      glow = smoothstep(0.0, 0.12, phase) * smoothstep(1.0, 0.55, phase);
      drift = 0.0;
    }
    float from = 0.2 + 0.36 * uRingForm.z;
    float r0 = from + f * (0.2 + 0.66 * uRingForm.w) + uRingMove.z * 0.13 * drift;
    if (sent) {
      f = 0.3;
      r0 = from * 0.5 + age * 0.95;
      glow = 1.5 * exp(-age * 1.1) * smoothstep(0.0, 0.1, age);
    } else {
      for (int k = 0; k < 3; k++) if (uKnocks[k] > 0.0) {
        float d = (r0 - from * 0.5 - uKnocks[k] * 0.95) / 0.11;
        glow += 0.8 * exp(-d * d) * exp(-uKnocks[k] * 0.8);
      }
    }
    vec2 p = m * (q - h * near * uRingHand.z * 0.14 * (0.3 + f));
    p.y /= lean * (1.0 + 0.25 * p.y * uRingTurn.z);
    float r = length(p);
    // Too far from this ring for any of its light.
    if (abs(r - r0) > 0.42) continue;
    float side = abs(p.x) / max(r, 1e-4);
    // The further out a ring is, the shorter it is.
    float shape = pow(side, (0.7 + 4.5 * uRingMove.w) * (0.7 + 4.0 * f));
    float wide1 = (0.0015 + 0.017 * uRingForm.y) * shape * (0.45 + 0.55 * min(glow, 1.4)) * (1.0 + 2.4 * uRingHand.x * min(local, 1.2));
    float bright = shape * (0.05 + glow) * (1.0 + 1.1 * uRingHand.y * local);
    float s = r - r0 - 0.03 * uRingHand.x * local;
    float px = dot1 * mix(1.0, 1.0 / lean, abs(p.y) / max(r, 1e-4));
    vec3 d = abs(s + vec3(-1, 0, 1) * uRingHand.w * 0.022);
    vec3 line = smoothstep(wide1 + px, max(wide1 - px, -px), d) * min(1.0, (wide1 + 0.4 * px) / px);
    vec3 spill = exp(-d / (0.011 + 1.6 * wide1)) * 0.5 + exp(-d / 0.07) * 0.13;
    vec3 hue = sent ? ramp(0.5 + 0.5 * sin(age * 3.0)) : ramp(f);
    c += hue * (line * 1.1 + spill) * min(bright, 1.7);
    hot += dot(line, vec3(0.333)) * min(bright, 1.4) * smoothstep(0.25, 1.2, bright) * 0.5;
  }
  return c;
}
`;

const motions = ["pulse", "ripple", "breathe"];

/** The uniforms of `ringLight` at a moment. `clicks` are the ages of the clicks in seconds. */
export const ringUniforms = (
  look: RingLook,
  time: number,
  clicks: readonly number[],
  turn = 0,
): Record<string, number | number[]> => ({
  uRingForm: [look.count, look.thickness, look.radius, look.spacing],
  uRingMove: [motions.indexOf(look.motion), time * 0.2 + 0.35, look.expansion, look.taper],
  uRingHand: [look.swell, look.pointerLight, look.parallax, look.fringe],
  uRingTurn: [
    (look.rotation * Math.PI) / 180 + look.spin * time * 0.5 + turn,
    (look.tilt * Math.PI) / 180,
    Math.sin((look.tilt * Math.PI) / 180),
  ],
  uKnocks: [0, 1, 2].map((i) => clicks[i] ?? 0),
});
