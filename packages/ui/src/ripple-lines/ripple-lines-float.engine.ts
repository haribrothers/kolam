// Two or three ribbons of fine lines that float in an empty box. Each is wound about its own length,
// so its lines pinch together where it stands on edge and fan out where it lies flat. The last one
// drawn is the nearest: crisp and white-hot, with the others softer and dimmer behind it.
import { linePainter } from "./ripple-lines.engine";

// uRibbon: lines in each, gap in box heights, depth blur, spread. uTurn: bend, tilt, lean.
const float = `
uniform vec4 uRibbon;
uniform vec3 uTurn;
uniform float uLine, uBands;
float open;
vec3 lie(float u, float row, float line, float depth) {
  float k = uWave.y, t = uTime * 0.24, own = row * 2.4 + seed(2);
  float middle = uRibbon.w * (row == 0.0 ? 0.03 : row == 1.0 ? -0.17 : 0.2)
    + (row == 1.0 ? 0.3 : row == 0.0 ? -0.2 : -0.05) * u * uRibbon.w
    + uWave.x * (0.16 * sin(u * 2.1 * k + own + t) + 0.05 * sin(u * 4.3 * k - own * 1.7 - t * 1.4)) * open;
  // How far it has turned about itself here, each line a little after the last.
  float turn = uWave.z * (u * 2.7 * k + t * 1.3 + own * 1.9 + line * 0.42) + 0.6;
  float fan = 0.75 + 0.95 * (0.5 + 0.5 * sin(u * 1.7 * k + own * 2.3 - t * 0.8));
  float near = 1.0 + u * uTurn.y;
  float y = middle + line * uRibbon.y * 0.5 * (uRibbon.x - 1.0) * fan * mix(0.12, cos(turn), open) * near;
  return vec3(u, y, sin(turn) * line);
}
vec2 moved(vec3 at, float depth) {
  vec2 p = spin(uLay.x) * at.xy;
  // What is nearer moves further as the view turns to the pointer.
  p -= (uPointer.xy - mid()) * min(uPointer.z, 1.5) * uTurn.z * 0.07 * (1.0 - depth);
  vec2 d = p + mid() - uPointer.xy;
  p += d * reach(d, uReach * 0.95) * uHold.x * uTurn.x * 1.5;
  // A click stirs them round the place, and the curl unwinds.
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    vec2 w = p + mid() - uWaves[i].xy;
    float curl = 7.5 * smoothstep(0.0, 0.5, age) * exp(-age * 2.2 / uHold.y) * mix(1.0, cos(age * 5.0), uHold.z * 0.6);
    p += spin(curl * reach(w, uReach * 1.3)) * w - w;
  }
  return p;
}
void main() {
  open = uShine.w;
  int many = int(uRibbon.x);
  float row = uBands - 1.0 - float(gl_InstanceID / many);
  float line = many > 1 ? float(gl_InstanceID % many) / float(many - 1) * 2.0 - 1.0 : 0.0;
  float depth = row * 0.5;
  float u = (along() * 2.0 - 1.0) * (uLay.y + 0.3);
  vec3 at = lie(u, row, line, depth);
  vec2 a = moved(at, depth);
  vec2 b = moved(lie(u + 0.004, row, line, depth), depth);
  float spot = line / (0.75 * uShine.y);
  // Light runs along the ribbon, strongest in its middle lines.
  float run = 0.5 + 0.5 * sin(u * 2.2 - uTime * 0.5 + row * 2.0);
  float hot = uShine.x * exp(-spot * spot) * (0.35 + 0.65 * run);
  float scan = (u / uLay.y - uShine.z) / 0.16;
  hot += 1.2 * exp(-scan * scan);
  float blur = depth * uRibbon.z;
  vec2 hand = a + mid() - uPointer.xy;
  hot += 0.6 * reach(hand, uReach * 1.1) * min(uPointer.z, 1.5);
  float light = (0.72 + 0.28 * at.z + hot * (1.0 - 0.75 * depth)) * (1.0 - 0.42 * depth) * (0.35 + 0.65 * open);
  vec3 hue = ramp(clamp(line * 0.5 + 0.5 + 0.18 * sin(u * 1.4 - uHold.w), 0.0, 1.0));
  put(a, b - a, u, uLine * (0.62 + 0.5 * hot * (1.0 - depth)), 0.5 + blur * 3.2 * uPx, hue, light / (1.0 + blur * 1.1));
}`;

export const createFloat = linePainter(float, () => ({
  lay({ scene, eased }) {
    const { settings: look, height } = scene;
    return {
      lines: look.bands * look.linesEach,
      pieces: Math.round(150 / (1 + eased * 0.35)),
      uniforms: {
        uBands: look.bands,
        uRibbon: [
          look.linesEach,
          (look.lineGap * look.scale) / height,
          look.depthBlur,
          look.spread,
        ],
        uTurn: [look.bendStrength, Math.tan((look.tilt * Math.PI) / 180) * 0.7, look.lean],
      },
    };
  },
}));
