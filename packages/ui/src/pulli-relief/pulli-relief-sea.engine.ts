// The sea: a ray from the shore to the first swell it meets, stepped along, then back and on in
// smaller steps. Long swells sharpen toward their crests, with smaller ones on their backs. Light comes
// through the thin top of a wave and dies in the trough; the sun stands over the horizon and lays a
// broad path toward the shore, which leaves the sides in the dark.
import { pulliRelief } from "./pulli-relief.engine";

const surface = `float seaAt(vec2 q, float near) {
  float t = uTime * 0.6;
  q = turned(uMove.x - 0.35) * q + vec2(0, uMove.y);
  q += 0.3 * vec2(sin(q.y * 0.7 + t * 0.3), sin(q.x * 0.6 + 1.0));
  float h = 0.0;
  float size = 1.0;
  vec2 w = vec2(0.22, 1.25);
  for (float i = 0.0; i < 4.0; i++) {
    float s = 1.0 - abs(sin(dot(q, w) + t * (0.7 + 0.25 * i) + i * 1.7));
    h += s * sqrt(s) * size;
    size *= 0.36 * near;
    w = mat2(1.1, 1.35, -1.35, 1.1) * w;
  }
  return 0.6 * h + uShape.w * near * 0.1 * noise(q * 7.0 + t);
}
void look() {
  float horizon = 1.4 * (1.0 - uView.x) * (1.0 - uView.x) + uView.y * 0.4;
  vec3 ray = normalize(vec3(c.x, c.y - horizon + c.x * uView.z * 0.4, 1.15));
  float tall = uShape.y * 0.62;
  vec3 lamp = normalize(vec3(sin(uLamp.x) * 1.4 + 0.25, 0.3, 1.0));
  vec2 apart = ray.xy - vec2(lamp.x, 0.05);
  apart *= apart;
  float sun = exp(-dot(apart, vec2(9, 190)));
  float lane = exp(-apart.x * 4.0);
  float sky = 0.62 * exp(-max(ray.y, 0.0) * 20.0) * (0.25 + 0.75 * lane);
  if (ray.y < -0.012) {
    float s = max(0.0, 1.25 - tall) / -ray.y;
    float gap = min(tall, 1.25) / -ray.y / 26.0;
    float near = 1.0;
    for (int i = 0; i < 36 && gap > 0.004 * s; i++) {
      near = exp(-s * 0.05);
      if (1.25 + ray.y * s < seaAt(ray.xz * s / size + seed, near) * tall * near) {
        s -= gap;
        gap *= 0.33;
      }
      s += gap;
    }
    vec2 q = ray.xz * s / size + seed;
    float e = 0.03 + 0.012 * s;
    float h = seaAt(q, near);
    vec2 dip = vec2(seaAt(q + vec2(e, 0), near) - h, seaAt(q + vec2(0, e), near) - h) / e * tall * near / size;
    dip -= slope * vec2(1, -1) * 0.6;
    vec3 n = normalize(vec3(-dip.x, 1.0, -dip.y));
    float path = pow(max(dot(reflect(ray, n), lamp), 0.0), 7.0);
    tone = (0.95 * h * h * clamp(0.75 + 0.35 * dip.y, 0.5, 1.0) + 0.3 * pow(1.0 + min(dot(n, ray), 0.0), 4.0)) * (0.6 + 0.8 * noise(q * vec2(2.2, 7.0) + uTime * 0.3)) + uLamp.y * (1.15 * pow(path, 8.5) + 0.4 * path) - 0.06;
    crest = smoothstep(1.12 - 0.8 * uShape.z, 1.2 - 0.5 * uShape.z, h) * near;
    tone += crest * 0.35;
    tone *= 0.3 + 1.35 * lane;
    air = exp(-s * 0.11 * uView.w);
    tone = mix(sky, tone, air);
    crest *= air;
  } else {
    tone = (sky + 0.4 * sun * uLamp.y) * (0.35 + uView.w);
    crest = sun * 0.4;
  }
  tone += (uMore.x - 1.0) * 0.45;
}`;

/** Draws the marks over a sea, or nothing without WebGL2. */
export const createSea = (canvas: HTMLCanvasElement) => pulliRelief(canvas, surface, 1.9);
