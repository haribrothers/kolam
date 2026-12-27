// The image as a card of paper with torn edges. A fast pointer tears the edges further, with bites,
// loose flakes and strips that run, and the card tips toward it; within a second it heals.
import { ripplePainter } from "./image-ripple.engine";

// uTear: how torn it is now, how much stays torn at rest, the size of a bite and how fine the
// fringe is. uCard: how far the card has drifted, in px, and how far it tips each way. uHot: where
// the pointer tore it, and the corners. uSeed: the tears' own number and how far they have crept.
const fragment = `
uniform vec4 uTear, uCard;
uniform vec3 uHot;
uniform vec2 uSeed;
float fibre(vec2 p, int many) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 4; i++) if (i < many) { sum += part * noise(p); p = p * 2.03 + 7.1; part *= 0.5; }
  return sum / (1.0 - part * 2.0);
}
void main() {
  vec2 c = uBox * 0.5;
  vec2 s = here() - c - uCard.xy;
  // Onto the tipped card, seen in perspective from 1600 px away.
  float k = 1.0 - (uCard.z * s.x + uCard.w * s.y) / 1600.0;
  vec2 q = s / k + c;
  vec2 e = abs(q - c) - c + uHot.z;
  float d = uHot.z - length(max(e, 0.0)) - min(max(e.x, e.y), 0.0);
  float t = uSeed.y;
  vec2 seed = vec2(uSeed.x * 7.13, uSeed.x * 3.71);
  float most = min(uBox.x, uBox.y) * 0.34;
  float lit = 1.0 + (uCard.z * s.x + uCard.w * s.y) / 1600.0 * 4.0;
  if (d > most + 14.0) { o = pic(q) * vec4(vec3(lit), 1); return; }
  float near = exp(-dot(q - uHot.xy, q - uHot.xy) / (most * most * 2.0));
  float bite = noise(q / uTear.z + seed + t * 0.15);
  bite *= bite;
  // Narrow strips that run in from the top and the foot.
  float strip = smoothstep(0.62, 0.92, noise(vec2(q.x / (uTear.z * 0.16), seed.y + t * 0.3)));
  float run = strip * smoothstep(0.25, 0.5, abs(q.y - c.y) / uBox.y) * uTear.x;
  int many = 1 + int(uTear.w * 3.0);
  float fine = fibre(q / mix(16.0, 3.0, uTear.w) + seed + vec2(t, -t * 0.7), many);
  float deep = uTear.y * 7.0 + 2.0 + uTear.x * (0.35 + 0.65 * near) * uTear.z * (0.4 + 2.4 * bite) + run * uTear.z * 1.4;
  float edge = min(deep, most) + (fine - 0.5) * (4.0 + 6.0 * uTear.y + 14.0 * uTear.x);
  vec4 c0 = vec4(0);
  if (d > edge) {
    // What runs is smeared toward the foot.
    c0 = pic(q - vec2(0, run * 22.0 * sign(q.y - c.y) * smoothstep(edge + 30.0, edge, d)));
    // Torn paper shows its white fibres along the tear.
    float rim = smoothstep(edge + 1.2 + 2.5 * fine, edge, d);
    c0.rgb = mix(c0.rgb * lit, vec3(0.93, 0.91, 0.86) * c0.a, rim * 0.85);
  } else {
    // Loose flakes, carried outward the more it is torn.
    vec2 out1 = normalize(q - c + 0.001);
    float size = uTear.z * 0.1 + 5.0;
    vec2 f = q - out1 * uTear.x * size * 1.6;
    vec2 cell = floor(f / size);
    float h = hash(cell + seed);
    vec2 inside = fract(f / size) - 0.5 + (noise(f / size * 3.0 + seed) - 0.5) * 0.5;
    float flake = step(0.86 - uTear.x * 0.22, h) * smoothstep(0.34, 0.28, length(inside)) * step(edge - size * 3.0, d);
    if (flake > 0.0) c0 = pic(f) * vec4(vec3(0.9 + 0.2 * h), 1);
    // Under a tear its shadow falls on the ground.
    else c0 = vec4(0, 0, 0, 0.22 * exp(-(edge - d) / 3.0) * step(-uInset - 1.0, d));
  }
  o = c0;
}`;

interface Card {
  /** How torn it is, where it was torn, and the card's drift and tip, eased. */
  torn: number;
  hot: [number, number];
  drift: [number, number];
  tip: [number, number];
  time: number;
}

/** Draws the torn card, or nothing without WebGL2. */
export const createTurbulence = ripplePainter<Card>({
  fragment,
  // It comes in torn, and heals.
  start: (look) => ({
    torn: look.entrance ? 1.2 : 0,
    hot: [0, 0],
    drift: [0, 0],
    tip: [0, 0],
    time: 0,
  }),
  advance(card, { look, x, y, on, speed, seconds, width, height }) {
    card.time += seconds;
    // It tears as fast as the pointer moves and heals within a second.
    const asked = on ? Math.min(1.3, (speed / 1400) * look.sensitivity * look.strength) : 0;
    const resting = look.idle * 0.22 * (0.5 + 0.5 * Math.sin(card.time * 0.8));
    const heal = Math.exp(-seconds * 3.6 * look.recovery);
    card.torn = Math.max(card.torn * heal, resting);
    if (asked > card.torn) card.torn += (asked - card.torn) * Math.min(1, seconds * 12);
    const ease = 1 - Math.exp(-seconds * 6);
    if (on)
      card.hot = [card.hot[0] + (x - card.hot[0]) * ease, card.hot[1] + (y - card.hot[1]) * ease];
    // The card leans and moves a little toward the pointer, and back when it goes.
    const [ux, uy] = on ? [x / width - 0.5, y / height - 0.5] : [0, 0];
    const reach = Math.min(width, height) * 0.06 * look.travel;
    card.drift = [
      card.drift[0] + (ux * reach - card.drift[0]) * ease,
      card.drift[1] + (uy * reach - card.drift[1]) * ease,
    ];
    const lean = 0.16 * look.tilt;
    card.tip = [
      card.tip[0] + (-ux * lean - card.tip[0]) * ease,
      card.tip[1] + (-uy * lean - card.tip[1]) * ease,
    ];
  },
  press(card, { look, x, y }, strong) {
    card.torn = Math.max(card.torn, (strong ? 1.1 : 0.7) * look.strength);
    card.hot = [x, y];
  },
  values: (card, { look }) => ({
    uTear: [card.torn, look.fray, look.patternSize, look.detail],
    uCard: [...card.drift, ...card.tip],
    uHot: [...card.hot, look.radius],
    uSeed: [look.seed, card.time * look.flow],
  }),
  busy: () => true,
});
