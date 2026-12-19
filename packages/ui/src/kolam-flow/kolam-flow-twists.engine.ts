// A few thick cords, each three strands wound round each other, and each strand a bundle of fine
// threads. A strand is a round tube, so the ones in front hide the ones behind.
import { type FlowStyle, flowPainter } from "./kolam-flow.engine";

// uForm: cords, twist, spread, depth. uGrid: the steps along a strand and round it.
const place = `
uniform vec4 uForm;
out vec3 vFace;
vec3 spine(float x, float c) {
  float t = uTime * 0.16;
  float which = uForm.x > 1.0 ? c / (uForm.x - 1.0) * 2.0 - 1.0 : 0.0;
  float own_ = rnd(ivec3(int(c), 3, int(uSeed)));
  return vec3(x, 0.34 * which * uForm.z + 0.1 * sin(x * 1.7 + own_ * 6.0 + t) + 0.12 * which * sin(x * 1.1 + t * 0.6),
    uForm.w * (0.25 * sin(x * 1.3 + own_ * 9.0 - t * 0.8) + 0.12 * which));
}
float fat(float c) { return 0.052 * (0.8 + 0.35 * rnd(ivec3(int(c), 4, int(uSeed)))) * uWide / 2.0; }
vec3 strand(float x, float c, float j, float push) {
  float r = fat(c) * (1.0 + push);
  float a = x * uForm.y * 5.2 + j * 2.0944 + uTime * 0.35 + c;
  return spine(x, c) + vec3(0, sin(a), cos(a)) * r;
}
void main() {
  float c = floor(float(gl_InstanceID) / 42.0);
  float j = floor(mod(float(gl_InstanceID), 42.0) / 14.0);
  float n = mod(float(gl_InstanceID), 14.0);
  float L = halfway() * 1.25 + 0.1;
  float x = (along() * 2.0 - 1.0) * L;
  vec2 hand = toFlow(uPointer.xy);
  float lit = 0.0;
  float push = 0.0;
  vec2 d = spine(x, c).xy - hand;
  float near = exp(-dot(d, d) / (uReach * uReach)) * uPointer.z;
  push += near * 0.9;
  lit += near * 0.5;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float off = abs(x - toFlow(uWaves[i].xy).x) - uWaves[i].z * 0.9;
    float go = bell(off / 0.14) * exp(-uWaves[i].z * 0.6);
    push += go * 0.8;
    lit += go * 0.8;
  }
  // The thread winds round its strand the other way, as in a laid rope.
  float r = fat(c) * 0.98;
  vec3 p = strand(x, c, j, push);
  vec3 e = strand(x + 0.01, c, j, push);
  float a = n / 14.0 * TAU - x * uForm.y * 9.0;
  float a2 = n / 14.0 * TAU - (x + 0.01) * uForm.y * 9.0;
  vec3 at = p + vec3(0, sin(a), cos(a)) * r;
  vec3 to = e + vec3(0, sin(a2), cos(a2)) * r;
  float see = 1.0 / max(1.0 - at.z * 0.8, 0.3);
  float see2 = 1.0 / max(1.0 - to.z * 0.8, 0.3);
  vFace = vec3(sin(a), cos(a), side());
  vLine = vec4(side(), lit, at.z, 0);
  float shown = step(x, (uDraw * 2.3 - 1.15) * L + 0.1 * rnd(ivec3(gl_InstanceID, 1, 1)));
  vInk = vec4(ramp(uCount > 2.5 || uForm.x < 2.0 ? j / 2.0 : c / max(uForm.x - 1.0, 1.0)), shown);
  // On its strand's far side it is hidden, so it takes up no pixels there.
  float wide = r * 0.235 * see * step(-0.6, cos(a));
  lay(at.xy * see, to.xy * see2, wide * uScale);
  gl_Position.z = -at.z * 0.9 - 0.02 * cos(a) ;
}`;

const paint = `
in vec3 vFace;
void main() {
  if (vInk.a < 0.5) discard;
  // Each thread is round, on a strand that is round: light from above and the near side.
  float k = vFace.z;
  vec3 n = normalize(vec3(0.75 * k + 0.9 * vFace.x, vFace.y + 0.35 * sqrt(max(1.0 - k * k, 0.0)), 0.45));
  float lamp = max(dot(n, normalize(vec3(-0.75, 0.65, 0.2))), 0.0);
  float shine = pow(max(dot(n, normalize(vec3(-0.5, 0.85, 0.35))), 0.0), 40.0);
  float rim = pow(1.0 - abs(vFace.y), 3.0);
  float near = clamp(0.75 + vLine.z * 1.6, 0.25, 1.4);
  float groove = 1.0 - 0.75 * pow(abs(k), 4.0);
  if (uDark > 0.5) {
    float fill = max(dot(n, vec3(0.75, 0.3, 0.1)), 0.0);
    vec3 c = vInk.rgb * (0.07 + 0.22 * fill + 1.0 * lamp * lamp + 0.8 * vLine.y * lamp) * groove * near + vec3(1) * shine * (0.5 + 0.8 * vLine.y) * near;
    o = vec4(c, 1);
  } else o = vec4(vInk.rgb * (0.4 + 0.75 * lamp) * groove + vec3(0.7) * shine, 1);
}`;

const twists: FlowStyle = {
  place,
  paint,
  solid: true,
  strips: ({ scene: { settings }, eased }) => [
    Math.min(settings.count, 8) * 42,
    eased > 2 ? 110 : 170,
  ],
  uniforms: ({ scene: { settings: look } }) => ({
    uForm: [Math.min(look.count, 8), look.twist, look.spread, look.depth],
  }),
};

/** Draws the twists style, or nothing without WebGL2. */
export const createTwists = (canvas: HTMLCanvasElement) => flowPainter(canvas, 3, twists);
