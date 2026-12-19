// A tunnel of light seen from inside. Three rings of rays, each with a width, a colour and a lit
// streak of its own, turn and lean by different amounts, so rays widen, thin out and swap places.
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uForm: ray width, rays, core, bend. uMore: twist, flow, tumble, turn. uView: the middle, zoom.
const fragment = `
uniform vec4 uForm, uMore;
uniform vec3 uView;
void main() {
  vec2 q = (at() - uView.xy) / uView.z;
  float light = 0.0, hot = 0.0, all = 0.0;
  vec3 hue = vec3(0);
  float far = length(q);
  float wave = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float at_ = uWaves[i].z * 1.25;
    wave += bell((far - at_) / 0.16) * exp(-uWaves[i].z * 0.7) * smoothstep(0.0, 0.1, uWaves[i].z);
  }
  vec2 d = at() - uPointer.xy;
  float near = exp(-dot(d, d) / (uReach * uReach * 2.5)) * uPointer.z;
  bool even = uForm.y > 0.5;
  for (int k = 0; k < (even ? 1 : 3); k++) {
    float deep = float(k);
    // Each ring leans its own way, so its rays meet a little apart from the others'.
    float lean = even ? 0.0 : 1.0;
    vec3 way = vec3(q, 0.85);
    float a = uMore.z * (0.22 + 0.1 * deep) * lean;
    way.yz = spin(a * sin(uTime * 0.23 + deep * 2.1)) * way.yz;
    way.xz = spin(a * cos(uTime * 0.19 + deep * 1.7)) * way.xz;
    vec2 v = way.xy / max(way.z, 0.15);
    float r = length(v);
    float out_ = log(r + 0.06);
    float angle = atan(v.y, v.x) / TAU;
    angle += uTime * 0.012 * uMore.w * (k == 1 ? -1.3 : 1.0) + uMore.x * 0.11 * out_;
    angle += uForm.w * 0.09 * sin(out_ * 2.2 + deep + uTime * 0.2);
    float n = even ? uForm.y : 9.0 + deep * 5.0;
    float u = fract(angle) * n;
    float id = floor(u);
    ivec3 own = ivec3(int(id), k, int(uSeed));
    float r1 = rnd(own), r2 = rnd(own + ivec3(0, 10, 0)), r3 = rnd(own + ivec3(0, 20, 0)), r4 = rnd(own + ivec3(0, 30, 0));
    float half_ = even ? 0.24 : mix(0.06, 0.62, r1 * r1) * (0.75 + 0.35 * sin(uTime * (0.2 + 0.2 * r2) + r3 * 9.0));
    half_ *= uForm.x;
    float off = abs(fract(u) - (even ? 0.5 : 0.35 + 0.3 * r2));
    float ray = smoothstep(half_, half_ * 0.25, off) * smoothstep(0.5, 0.36, off);
    if (!even) ray *= step(0.14, r4);
    // The dark middle, then brighter and brighter outward.
    float core = 0.25 * uForm.z;
    float grow = smoothstep(core * (0.8 + 0.7 * r3), core * 2.2 + 0.35, r);
    // A lit streak runs out along each ray, over and over.
    float t = fract(r2 + uTime * 0.07 * uMore.y * (0.6 + 0.8 * r3));
    float streak = bell((out_ + 1.6 - 2.4 * t) / 0.34) * smoothstep(0.0, 0.2, t) * smoothstep(1.0, 0.75, t);
    float fine = 0.75 + 0.5 * soft(vec2(u * 9.0, out_ * 3.0 - uTime * 0.3 * uMore.y), 40 + k);
    float b = ray * grow * fine * (0.3 + 0.28 * r3 + 0.62 * streak) * (1.0 - 0.18 * deep);
    b *= 1.0 + 0.8 * near + 1.1 * wave;
    hue += ramp(clamp(r3 * 0.8 + 0.2 * out_ + 0.15, 0.0, 1.0)) * b;
    light += b;
    hot += b * clamp(0.55 * streak * streak + 0.5 * wave + 0.2 * near, 0.0, 0.7);
  }
  float open = smoothstep(0.0, 0.5, uOpen * 2.2 - far);
  lit(hue / max(light, 1e-4), light * open, hot / max(light, 1e-4));
}`;

const burst: SpectrumStyle = {
  fragment,
  uniforms({ now, scene: { settings: look, width, height } }) {
    const pull = now.near * look.pointerPull * 0.28;
    const middle = [width / height / 2 + (look.offsetX * width) / height, 0.5 + look.offsetY];
    const [x = 0, y = 0] = middle;
    return {
      uForm: [look.rayWidth, look.rays, look.core, look.bend],
      uMore: [
        look.twist,
        look.flow,
        look.turn === "tumble" ? 1 : 0.35,
        look.turn === "around" ? 2.5 : look.turn === "tumble" ? 1 : 0,
      ],
      uView: [x + (now.x - x) * pull, y + (now.y - y) * pull, look.zoom],
    };
  },
};

/** Draws the burst style, or nothing without WebGL2. */
export const createBurst = spectrumPainter(burst);
