// One perfect ring of light, empty inside, with a hot arc that orbits it.
import { orbPainter, radians } from "./glow-orb.engine";

// uRing: bleed, wobble, highlight, trail.
const halo = `
uniform vec4 uRing;
uniform vec2 uTip;
uniform float uArc, uLit;
void main() {
  vec2 q = ball(at());
  // The ring's own plane, seen a little in perspective when it is tipped.
  float far = 1.0 + 0.28 * (q.y * sin(uTip.x) + q.x * sin(uTip.y));
  q = q * far / max(cos(uTip.yx), 0.2);
  float r = length(q);
  float a = atan(q.y, q.x);
  vec2 way = vec2(cos(a), sin(a));
  float t = uTime * 0.5;
  vec2 h = hand();
  float near = min(uPointer.z, 2.0);
  float toward = near * exp(-dot(way - normalize(h + 1e-4), way - normalize(h + 1e-4)) * 2.6);
  float bend = 0.34 * sin(2.0 * a + t * 0.9) + 0.22 * sin(3.0 * a - t * 1.3 + 1.0) + 0.12 * sin(5.0 * a + t * 1.7);
  float edge = 0.98 + 0.012 * sin(uTime * 0.9) + uRing.y * 0.07 * bend + 0.085 * toward;
  edge += uMood.w * uLevel * (0.05 * sin(3.0 * a + uTime * 3.1) + 0.03 * sin(7.0 * a - uTime * 4.3));
  edge += uMood.z * 0.015 * sin(2.0 * a - uTurn * 4.0);
  float pulse = 0.0, sent = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float age = uWaves[i].z;
    pulse += exp(-age * 2.4) * smoothstep(0.0, 0.14, age);
    for (float k = 0.0; k < 2.0; k++) {
      float on = age - k * 0.22;
      if (on <= 0.0) continue;
      float s = r - edge - on * 0.55;
      sent += exp(-abs(s) / 0.006) * exp(-on * 2.1) * smoothstep(0.0, 0.12, on) * (0.5 - 0.2 * k);
    }
  }
  edge += 0.03 * pulse;
  float s = r - edge;
  // The arc's head leads; behind it the light thins out along the ring.
  float behind = mod(uArc - a, TAU);
  float tail = 0.9 + 2.2 * uRing.w;
  float arc = smoothstep(0.0, 0.5, behind) * pow(max(1.0 - behind / (0.55 + tail), 0.0), 1.6);
  arc *= uRing.z;
  vec3 hue = mix(uColors[0], uColors[1], 0.5 + 0.5 * sin(a + t * 0.4 - 0.6));
  hue = mix(hue, uColors[2], 0.35 * (0.5 + 0.5 * sin(2.0 * a - t * 0.5)));
  float alive = 0.62 + 0.75 * soft(way * 2.2 + vec2(t, -t) * 0.7, 6);
  float bright = 0.75 + 0.5 * uMood.y * uLevel + 0.35 * max(uLit, near * 0.6) + 0.5 * toward + 0.6 * pulse;
  float px = dot1();
  float line = exp(-pow(max(s, 0.0) / (px * 1.1), 1.4)) * exp(min(s, 0.0) / 0.013);
  // How far the light bleeds inward: about a tenth of the ring at the middle setting.
  float deep = 0.03 + 0.3 * uRing.x;
  float glow = s > 0.0 ? 0.5 * exp(-s / 0.018) : (0.5 * exp(s / (deep * 0.3)) + 0.62 * exp(-pow(-s / (deep * 1.25), 1.5))) * alive;
  float rim = exp(-abs(s) / 0.05);
  float open = uOpen >= 1.0 ? 1.0 : smoothstep(0.0, 0.5, uOpen * (TAU + 0.5) - mod(a - 0.9, TAU));
  float hot = arc * (line * 1.3 + 0.75 * exp(-abs(s) / 0.022) + 0.2 * (s < 0.0 ? exp(s / (deep * 0.6)) : 0.0));
  vec3 c = hue * bright * (line * 1.5 + glow * (1.0 + 1.1 * arc)) + hue * sent;
  lit(c * open, (hot * (0.9 + 0.3 * bright) + 0.25 * line * bright * rim) * open);
}`;

/** Draws the halo style, or nothing without WebGL2. */
export const createHalo = orbPainter(halo, (look, { arc, swing }) => ({
  uRing: [look.bleed, look.wobble, look.highlight, look.trail],
  uTip: [radians(look.tiltX), radians(look.tiltY)],
  uArc: (((arc + swing) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2),
  uLit: look.alwaysLit ? 1 : 0,
}));
