// Thin arms of light in layers at several depths, winding into a dark centre.
import { type CorridorStyle, corridorPainter } from "./light-corridor.engine";

// uArms: arms in a layer, layers, turns, how far they stray. uForm: line width, depth, blur, streaks.
// uTurn: which way, how far it has turned, how far the streaks and the colours have run. uEnd: how
// far the centre leans. uSpread: how many colours each runs through.
const vertex = `uniform vec4 uArms, uForm, uTurn;
uniform vec3 uEnd;
float z, arm;
// Where this arm is at s: 0 in the centre, 1 past the edge of the box.
vec2 path(float s) {
  float W = wide();
  float big = 0.56 * length(vec2(W, 1)) * uScale * mix(1.0 + 0.75 * uForm.y, 1.0 - 0.2 * uForm.y, z);
  float r = big * pow(0.045 / big, 1.0 - s);
  float a = TAU * ((arm + 0.35 * own(1)) / uArms.x + z * 0.31);
  a -= uTurn.x * (TAU * uArms.z * (1.0 - s)) - uTurn.y * (1.0 - 0.3 * z);
  r *= 1.0 + uArms.w * 0.13 * sin(a * 1.0 + own(2) * TAU + uTime * 0.2) * s;
  a += uArms.w * 0.12 * sin(s * 7.0 + own(3) * TAU);
  // One looks a little from the side, and the far layers lean after the pointer the most.
  vec2 p = r * vec2(cos(a) * pow(W, 0.3), sin(a) * 0.86);
  p = mat2(0.98, -0.2, 0.2, 0.98) * p;
  return vec2(0.5 * W, 0.5) + uEnd.xy * (1.0 - s) * mix(0.4, 1.0, z) + p;
}
void main() {
  float s = float(corner() / 2) / uSteps;
  arm = mod(float(strip()), uArms.x);
  z = uArms.y > 1.5 ? floor(float(strip()) / uArms.x) / (uArms.y - 1.0) : 0.4;
  vec2 p = path(s), next = path(s + 0.003);
  float seed = own(4) * 60.0;
  // Thick here and a hairline there.
  float body = smoothstep(0.42, 0.95, soft(vec2(s * 5.0 + seed, uTime * 0.07), 1));
  // Streaks run in along it, each with a tail behind.
  float run = fract(s * 0.9 + uTurn.z * (0.8 + 0.5 * own(5)) + own(6));
  float streak = pow(1.0 - run, 5.0) * smoothstep(0.0, 0.03, run) * uForm.w;
  float other = fract(s * 0.9 + uTurn.z * (0.6 + 0.5 * own(7)) + own(8));
  streak += 0.7 * pow(1.0 - other, 8.0) * smoothstep(0.0, 0.03, other) * uForm.w;
  float light = mix(0.75, 0.4, z) * (0.22 + 0.8 * body) + 1.1 * streak;
  float hot = 0.85 * body * body + 0.9 * min(streak, 1.0);
  float grow = mix(0.3, 1.0, s);
  // It bends round the pointer and in its wake, and lights up there. The end of the wake is the
  // pointer itself, so a hand at rest holds the arms still.
  float near = 0.0;
  vec2 hand = p - uPointer.xy;
  float held = exp(-dot(hand, hand) / (uReach * uReach * 1.2)) * min(uPointer.z, 1.5);
  vec2 bent = hand * held, after = (next - uPointer.xy) * held;
  for (int i = 0; i < 8; i++) if (uTrail[i].z > 0.0) {
    vec2 d = p - uTrail[i].xy;
    float n = exp(-dot(d, d) / (uReach * uReach * 1.2)) * uTrail[i].z;
    n *= smoothstep(0.04, 0.16, distance(uTrail[i].xy, uPointer.xy));
    bent += d * n;
    after += (next - uTrail[i].xy) * n;
    near = max(near, n);
  }
  p += 0.32 * bent;
  next += 0.32 * after;
  near = max(near * 0.7, held);
  light += 0.9 * near;
  hot += 0.5 * near;
  // A click's light goes out from the centre.
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    float q = bell((length(p - vec2(0.5 * wide(), 0.5)) - uWaves[k].z * 0.75) / 0.13) * kept(k) * exp(-uWaves[k].z * 0.6);
    light += 1.3 * q;
    hot += 0.7 * q;
    grow *= 1.0 + 0.6 * q;
  }
  float w = uPx * uForm.x * grow * (0.45 + 1.9 * body + 1.5 * min(streak, 1.0));
  float blur = uForm.z * (1.0 - z) * (1.0 - z) * 7.0 * uPx * grow;
  light *= smoothstep(0.0, 0.12, s) * smoothstep(0.0, 0.25, uOpen * 1.25 - s);
  vInk = vec4(ramp(0.5 + 0.5 * sin(TAU * (s * uEnd.z * 0.9 - uTurn.w) + (arm + z * 2.0) * 1.3 * uEnd.z)), light * (1.0 - 0.25 * uForm.z * (1.0 - z)));
  // Out of focus the line itself gives way to its soft edge.
  vHot = vec3(hot, blur > 0.7 ? 0.8 : 0.3, 0);
  lay(p, next, blur > 0.7 ? w * 0.6 : w, blur + 1.4 * w, 0.0);
}`;

const spiral: CorridorStyle = {
  vertex,
  opens: 1.2,
  uniforms({ now, seconds, scene: { settings: look, still, width, height } }) {
    // A click speeds everything up for a moment. The clock runs ahead, so a saved moment keeps it.
    if (!still)
      for (const { age } of now.waves)
        now.time += seconds * look.speed * 3 * Math.exp(-age * 2.2) * Math.min(1, age * 6);
    const pull = 0.3 * now.near * look.pointerPull;
    return {
      uArms: [Math.min(12, look.lines), look.layers, look.twist, look.bend],
      uForm: [look.lineWidth, look.depth, look.depthBlur, look.streaks],
      uTurn: [
        look.turn === "right" ? 1 : -1,
        now.time * 0.13 * look.spin,
        now.time * 0.2,
        now.time * 0.1 * look.colorSpeed,
      ],
      uEnd: [(now.x - width / height / 2) * pull, (now.y - 0.5) * pull, look.colorSpread],
    };
  },
  strips({ scene: { settings: look } }, draw) {
    draw(220, Math.min(12, look.lines) * look.layers);
  },
};

/** Draws the spiral style, or nothing without WebGL2. */
export const createSpiral = corridorPainter(spiral);
