// One huge pyramid of light, seen through. Every side and edge of a pyramid runs to its tip, so a
// pixel is placed by where the line from the tip through it meets the foot. That keeps the sides
// straight and lets every colour narrow toward the tip, with no outline anywhere.
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uForm: height, colour bands. uFaces: where its two sides and the two edges between them meet the
// foot, from the middle. uTip: how far the tip is to the side, and how far the picture is rolled.
const fragment = `
uniform vec2 uForm, uTip;
uniform vec4 uFaces;
void main() {
  float W = wide();
  vec2 p = at() - uMove - vec2(0.5 * W, 0.8);
  p = spin(uTip.y) * vec2(p.x, -p.y) / uScale;
  float H = 0.76 * uForm.x * mix(0.02, 1.0, uOpen);
  float y = p.y / H;
  float tall = max(1.0 - y, 1e-3);
  float u = (p.x - uTip.x * y) / tall;
  float middle = 0.5 * (uFaces.x + uFaces.y), half_ = 0.5 * (uFaces.y - uFaces.x);
  // 0 at the sides and 1 in the middle.
  float in_ = 1.0 - sqrt(pow((u - middle) / half_, 2.0) + 0.004) + 0.03;
  // The face between the two edges. The edges are soft, and softer where the light is wide.
  float w = 0.055 * half_;
  float inner = smoothstep(uFaces.z - w, uFaces.z + w, u) * smoothstep(uFaces.w + w, uFaces.w - w, u);
  inner *= smoothstep(0.1, 0.5, in_);
  float up = clamp(y, 0.0, 1.0);
  // Each side runs through the colours from outside in, and is brightest where it meets the face.
  float edge = exp(-max(uFaces.z - u, 0.0) * 4.5 / half_ * step(u, middle) - max(u - uFaces.w, 0.0) * 4.5 / half_ * step(middle, u));
  float side = smoothstep(0.0, 0.26, in_) * (0.62 + 0.4 * edge) * (0.94 - 0.06 * (u - middle) / half_);
  float t = mix(0.95 * in_ * mix(0.7, 1.0, in_), 0.8 - 0.12 * up, inner);
  t = mix(min(t, 0.66), t, inner);
  if (uForm.y != 1.0) t = 1.0 - abs(1.0 - mod((0.95 * in_ + 0.25 * inner) * uForm.y, 2.0));
  // The face is darker and warm, and strongest just above the foot.
  float face = 0.2 + 0.5 * exp(-3.2 * up);
  float body = mix(side * (0.5 + 0.55 * exp(-2.2 * up)), face, inner);
  body *= smoothstep(1.0, 0.42, y) * smoothstep(-0.13, 0.05, p.y) * smoothstep(0.0, 0.05, in_);
  float hot = 0.0;
  vec2 d = at() - uPointer.xy;
  // What is dim answers most, so nothing burns out.
  body *= 1.0 + 1.1 * max(1.0 - body, 0.0) * exp(-dot(d, d) / (uReach * uReach * 2.0)) * uPointer.z;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float band = bell((y - uWaves[i].z * 0.62 + 0.05) / 0.1) * smoothstep(0.0, 0.2, uWaves[i].z);
    body *= 1.0 + (0.12 + 1.2 * max(1.0 - body, 0.0)) * band;
    hot += 0.08 * band;
  }
  // The glow at its foot: white in the middle, and a strong colour toward both ends.
  float e = abs(p.x) / (0.5 * W);
  float thick = mix(0.012, 0.03, uOpen) / uScale;
  // It fades more slowly below the foot, where nothing else is lit.
  float off = p.y < 0.0 ? -p.y / (thick * 2.1) : p.y / thick;
  float core = exp(-off * off * 0.5);
  float halo = exp(-off * (p.y < 0.0 ? 0.95 : 0.5));
  float white = exp(-e * e * 5.0);
  float bar = core * (0.26 + 0.3 * white) + 0.5 * halo * (0.6 + 0.4 * white);
  vec3 foot = mix(ramp(0.5), ramp(0.78), white);
  float sum = body * (1.0 - 0.6 * core) + bar;
  float burnt = (core * white * 1.1 + halo * white * 0.16) * bar + hot * body;
  sum += (rnd(ivec3(gl_FragCoord.xy, 5)) - 0.5) / 160.0 * step(0.004, sum);
  // On a light ground the foot is the same colour, only deeper, never a dark line.
  lit(mix(ramp(t), foot, bar / max(sum, 1e-4)), sum, burnt / max(sum, 1e-4) * (uDark > 0.5 ? 1.0 : 0.3));
}`;

const pyramid: SpectrumStyle = {
  fragment,
  uniforms({ now, scene: { settings: look, width, height } }) {
    const pull = now.near * look.pointerPull;
    const wide = width / height;
    const [x, y] = [now.x - wide / 2, now.y - 0.5];
    const tumbles = look.turn === "tumble";
    const round = { around: 0.11, tumble: 0.16, pointer: 0, none: 0 }[look.turn] * now.time;
    // The default seed opens on a view with a face between two sides.
    const turned =
      0.75 +
      (look.seed - 108) * 0.7 -
      round +
      (x / wide) * pull * (look.turn === "pointer" ? 2 : 1);
    const tipped = (tumbles ? 0.6 * Math.sin(now.time * 0.31 + 0.6) : 0.18) + y * 0.7 * pull;
    const reach = 0.86 * wide * look.baseWidth;
    // The corners of its square foot, nearer ones further out as it tips.
    const foot = [0, 1, 2, 3]
      .map((corner) => turned + (corner * Math.PI) / 2)
      .map((angle) => (reach * Math.cos(angle)) / (1 - 0.45 * Math.sin(angle) * Math.sin(tipped)))
      .sort((a, b) => a - b) as [number, number, number, number];
    return {
      uForm: [look.height, look.bands],
      uFaces: [foot[0], foot[3], foot[1], foot[2]],
      uTip: tumbles
        ? [
            0.3 * wide * Math.sin(now.time * 0.23 + 0.9) + x * 0.12 * pull,
            0.3 * Math.sin(now.time * 0.27 + 0.8),
          ]
        : [x * 0.12 * pull, 0],
    };
  },
};

/** Draws the pyramid style, or nothing without WebGL2. */
export const createPyramid = spectrumPainter(pyramid);
