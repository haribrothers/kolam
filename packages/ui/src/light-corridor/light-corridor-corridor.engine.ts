// A tube of fine fibres that all bend the same way into a dark middle. Light runs along a few of
// them at a time.
import { type CorridorStyle, corridorPainter, hue } from "./light-corridor.engine";

// uTube: fibres, line width, waviness, bend. uEnd: the far end, near fade, far fade. uPulse: length,
// width, softness, which way they run. uFlow: how far they have run, variety, 1 for the pulses.
const kit = `uniform vec4 uTube, uEnd, uPulse;
uniform vec3 uFlow, uLine;
vec2 oval() { return vec2(pow(wide(), 0.7), 1); }
float outer() { return length(vec2(0.5 * wide(), 0.5) / oval()) * 1.05; }
`;

const vertex = `${kit}
float fib(float i, int n) { return rnd(ivec3(int(i), n, int(uSeed) + 40)); }
// Where the fibre i is at s: 0 outside the box, 1 at the dark middle.
vec2 fibre(float i, float s) {
  float a = (i + 0.9 * fib(i, 1)) / uTube.x * TAU;
  a += uTube.w * (0.35 * s + 1.15 * s * s);
  a += uTube.z * 0.16 * sin(s * (4.0 + 3.0 * fib(i, 2)) + fib(i, 3) * TAU + uTime * 0.25) * s;
  float inner = 0.125 * uScale * (0.85 + 0.5 * fib(i, 4));
  float r = outer() * pow(inner / outer(), s);
  vec2 c = mix(vec2(0.5 * wide(), 0.5), uEnd.xy, s * s * (3.0 - 2.0 * s));
  return c + oval() * r * vec2(cos(a), sin(a));
}
void main() {
  float at = float(corner() / 2) / uSteps;
  float i = float(strip());
  float s = at, light, hot = 0.0, w, soft;
  vec3 c;
  float near;
  if (uFlow.z < 0.5) {
    near = mix(1.0, 0.25, s);
    w = 0.5 * uTube.y * uPx * mix(1.5, 0.75, s);
    soft = 0.0;
    light = mix(0.34, 0.06 + 0.6 * fib(i, 5) * fib(i, 5), uFlow.y);
    c = uLine;
    light *= smoothstep(0.0, 0.5, uOpen * 1.6 - s * 0.6);
  } else {
    // Each run of a pulse takes another fibre.
    float run = uFlow.x * (0.8 + 0.5 * own(21)) + own(22);
    float lap = floor(run);
    i = floor(rnd(ivec3(strip(), int(lap), 91)) * uTube.x);
    float length_ = 0.5 * uPulse.x * (0.6 + 0.8 * own(23));
    float head = (run - lap) * (1.0 + length_);
    s = head - length_ * at;
    if (uPulse.w < 0.0) s = 1.0 - s;
    // Hot behind its head, with a long tail.
    float front = smoothstep(0.0, 0.1 + 0.3 * uPulse.z, at);
    float tail = pow(max(1.0 - at, 0.0), 0.7 + 1.5 * uPulse.z);
    light = front * tail * 1.5 * smoothstep(0.0, 0.25, uOpen);
    hot = front * smoothstep(0.1, 0.55, tail);
    near = mix(1.0, 0.12, clamp(s, 0.0, 1.0));
    w = uPulse.y * uPx * 3.1 * near * (0.45 + 0.55 * tail) * (0.6 + 0.8 * own(24));
    soft = 2.6 * w + 1.5 * uPx;
    c = ramp(fract(fib(i, 6) * 0.8 + 0.15 * sin(i)));
  }
  vec2 p = fibre(i, clamp(s, 0.0, 1.0));
  // A click sends light down all of them at once.
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    float d = (s - uWaves[k].z * 0.85 + 0.12) / 0.2;
    float surge = exp(-d * d * (d < 0.0 ? 0.35 : 2.5)) * kept(k) * exp(-uWaves[k].z * 0.7);
    if (uFlow.z < 0.5) {
      c = mix(c, ramp(fib(i, 6)), min(1.0, surge * 2.0));
      light += 0.95 * surge;
      hot = max(hot, 0.55 * surge);
      w *= 1.0 + 1.3 * surge;
    }
  }
  vec2 d = p - uPointer.xy;
  light *= 1.0 + 0.9 * exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  light *= smoothstep(-0.02, 0.35 * uEnd.z + 0.01, s) * (1.0 - smoothstep(1.0 - 0.75 * uEnd.w - 0.02, 1.0, s));
  vInk = vec4(c, light);
  vHot = vec3(hot, uFlow.z * 0.34, 0);
  lay(p, fibre(i, clamp(s, 0.0, 1.0) + 0.004), w, soft, 0.0);
}`;

const under = `${kit}
uniform vec4 uWall;
void main() {
  vec2 p = at();
  // The tube's wall, darker the deeper it lies.
  float r = length((p - mix(uEnd.xy, vec2(0.5 * wide(), 0.5), 0.5)) / oval()) / outer();
  float a = atan(p.y - uEnd.y, p.x - uEnd.x);
  float silk = 0.7 + 0.3 * sin(a * 9.0 + log(r + 0.01) * 5.0 * uTube.w);
  lit(uWall.rgb, uWall.a * 0.55 * smoothstep(0.16, 1.0, r) * silk * uOpen, 0.0);
}`;

const corridor: CorridorStyle = {
  vertex,
  under,
  hasUnder: (look) => look.wallOpacity > 0,
  extra: (look) => [look.lineColor, look.pulseColor, look.wallColor],
  uniforms(frame) {
    const { now, scene } = frame;
    const { settings: look, width, height } = scene;
    const wide = width / height;
    const drift = 0.11 * look.sway;
    const lean = 0.34 * Math.min(1.5, now.near * look.pointerPull);
    const x = look.centerX * wide + drift * Math.sin(now.time * 0.21) * wide;
    const y = look.centerY + drift * Math.sin(now.time * 0.29 + 1.3);
    return {
      uTube: [look.lines, look.lineWidth, look.waviness, look.bend],
      uEnd: [x + (now.x - x) * lean, y + (now.y - y) * lean, look.nearFade, look.farFade],
      uPulse: [
        look.pulseLength,
        look.pulseWidth,
        look.pulseSoftness,
        look.travel === "inward" ? 1 : -1,
      ],
      uFlow: [now.time * 0.36 * look.pulseSpeed, look.variety, 0],
      uLine: hue(frame, 3),
      uHot: [...hue(frame, 2), 1],
      uWall: [...hue(frame, 1), look.wallOpacity],
    };
  },
  strips({ now, scene: { settings: look } }, draw) {
    draw(64, look.lines);
    draw(64, look.pulseCount, {
      uFlow: [now.time * 0.36 * look.pulseSpeed, look.variety, 1],
    });
  },
};

/** Draws the corridor style, or nothing without WebGL2. */
export const createCorridor = corridorPainter(corridor);
