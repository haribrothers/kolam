// A wall of mirror tiles in front of one scene of liquid chrome. A tile shows the piece of the scene
// it faces, so a fold runs on from tile to tile and breaks at every seam.
import { type SpectrumStyle, spectrumPainter } from "./spectrum.engine";

// uTile: size, gap, roundness, bevel. uLean: scatter, pointer tilt, rotation, sheen.
// uFold: swirl, ripple, bands, softness. uMore: glitter, range, print, print size.
const fragment = `
uniform vec4 uTile, uLean, uFold, uMore;
uniform vec3 uSky, uMetal;
float fold(vec2 p) {
  float t = uTime * 0.11;
  p *= 1.7;
  for (float i = 1.0; i < 4.0; i++) {
    p += (0.35 + 0.75 * uFold.x) / i * sin(p.yx * (0.9 + 0.8 * i) + vec2(t * 1.3, -t) + i * 1.7 + uSeed);
    p = spin(0.5) * p;
  }
  p += uFold.y * 0.07 * sin(p.yx * 11.0 + t * 6.0);
  return (p.x * 0.62 + 0.3 * sin(p.y * 1.3)) * uFold.z;
}
void main() {
  float W = wide();
  vec2 middle = vec2(0.5 * W, 0.5) + uMove;
  vec2 p = spin(uLean.z) * (at() - middle);
  vec2 cell = floor(p / uTile.x);
  vec2 home = (cell + 0.5) * uTile.x;
  vec2 q = (p - home) / uTile.x;
  ivec3 own = ivec3(cell, int(uSeed));
  vec2 r = vec2(rnd(own), rnd(own + ivec3(0, 0, 50)));
  vec2 place = home * spin(uLean.z) + middle;
  // A tile near the pointer tilts toward it.
  vec2 d = uPointer.xy - place;
  float near = exp(-dot(d, d) / (uReach * uReach * 1.6)) * uPointer.z;
  vec2 lean = d / max(length(d), 0.02) * near * uLean.y * smoothstep(0.0, 0.08, length(d));
  lean = spin(uLean.z) * lean;
  // Turning over: it narrows to a strip and opens again with another piece of the scene.
  float turn = (1.0 - smoothstep(0.0, 0.35, uOpen * 1.9 - 0.35 - 0.55 * length(place - middle) / max(W, 1.0))) * 0.5;
  float other = 0.0;
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float late = uWaves[i].z - 0.75 * length(place - uWaves[i].xy) - 0.1 * r.x;
    turn += smoothstep(0.0, 0.7, late);
    other += smoothstep(0.3, 0.4, late) * smoothstep(3.6, 1.2, uWaves[i].z);
  }
  float flat_ = cos(turn * TAU * 0.5);
  float side = sin(turn * TAU * 0.5);
  q.x /= max(abs(flat_), 0.02);
  q *= 1.0 + dot(q, lean) * 0.55 + 0.06 * near;
  // The glass, its rounded corner and its bevelled edge.
  float half_ = 0.5 - 0.5 * uTile.y;
  float round_ = uTile.z * half_;
  vec2 b = abs(q) - half_ + round_;
  float edge = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - round_;
  float px = 1.0 / (uTile.x * uResolution.y);
  float glass = clamp(0.5 - edge / px, 0.0, 1.0);
  if (glass <= 0.0) { o = uDark > 0.5 ? vec4(0) : vec4(0.02, 0.02, 0.03, 1) * 0.94; return; }
  vec2 tilt = (r - 0.5) * uLean.x * 0.62 + lean * 0.45 + other * vec2(0.8, 0.35);
  vec2 look = place + q * uTile.x * (1.0 + 0.5 * uLean.x) + tilt + vec2(side * 0.8, 0);
  float f = fold(look);
  float s = abs(fract(f) * 2.0 - 1.0);
  float give = 0.04 + 0.42 * uFold.w;
  // Chrome: a bright sky and a dark floor, with a thin bright line just past where they meet.
  float tone = smoothstep(0.5 - give, 0.5 + give, s);
  // The sky pales toward its top, and the floor has a soft light of its own.
  tone = 0.02 + tone * (0.42 + 0.62 * s * s) + 0.2 * bell((s - 0.2) / 0.06) + 0.06 * smoothstep(0.1, 0.0, s);
  tone += uLean.w * 0.5 * bell((fract(0.35 * (place.x + 0.6 * place.y) - uTime * 0.05) - 0.5 + 0.3 * q.x * uTile.x) / 0.09) * (0.3 + tone);
  tone *= 1.0 + 0.45 * near;
  float at_ = fract(f * 0.5 + 0.2 * look.y + 0.3 * r.x * uLean.x);
  at_ = abs(at_ * 2.0 - 1.0);
  // The colours run from cool to warm.
  vec3 tint = ramp(uMore.y == 1.0 ? 0.5 + 0.5 * at_ : uMore.y == 2.0 ? 0.35 * at_ : at_);
  tint /= max(max(tint.r, tint.g), max(tint.b, 0.05));
  if (uMore.y == 3.0) tint = mix(vec3(1), tint, 0.25);
  vec3 c = mix(vec3(1), tint, smoothstep(0.02, 0.3, tone) * 0.9) * uSky * tone;
  // Light from above and the left catches two of the edges.
  float lip = 0.02 + 0.07 * uTile.w;
  float rim = smoothstep(-lip, -lip * 0.35, edge) * uTile.w * 2.0;
  vec2 facing = abs(q.x) > abs(q.y) ? vec2(sign(q.x), 0) : vec2(0, sign(q.y));
  float lamp = dot(facing, normalize(vec2(-0.6, -0.8)) - lean);
  c = mix(c, uMetal * (lamp > 0.0 ? 0.25 + 0.65 * lamp : 0.04), clamp(rim, 0.0, 1.0) * 0.85);
  if (uMore.z > 0.5) {
    vec2 g = q / (0.42 * uMore.w);
    float mark;
    if (uMore.z > 1.5) mark = smoothstep(0.06, -0.06, length(g) - 0.5);
    else {
      vec2 m = floor((g + 0.5) * 5.0);
      mark = max(abs(g.x), abs(g.y)) < 0.5 ? step(0.45, rnd(ivec3(abs(m.x - 2.0), m.y, int(r.x * 999.0)))) : 0.0;
    }
    c = mix(c, uMetal * (1.0 - smoothstep(0.35, 0.6, tone)) * 0.9, mark * 0.75);
  }
  // Small glints that come and go, each a little star.
  float when = uTime * 0.35 + r.y * 7.0;
  ivec3 turnOf = own + ivec3(0, 0, 100 + int(floor(when)));
  if (rnd(turnOf) < 0.36 * uMore.x) {
    vec2 g = abs(q - (vec2(rnd(turnOf + 1), rnd(turnOf + 2)) - 0.5) * 0.7);
    c += exp(-(g.x * g.y * 700.0 + length(g) * 7.5)) * 2.6 * pow(sin(fract(when) * 3.1416), 2.0);
  }
  c *= 0.25 + 0.75 * abs(flat_);
  if (uDark < 0.5) c = 0.1 + 0.9 * c;
  if (uDark > 0.5) o = vec4(c * glass, 1);
  else o = mix(vec4(0.02, 0.02, 0.03, 1) * 0.94, vec4(min(c, 1.0), 1), glass);
}`;

const mosaic: SpectrumStyle = {
  fragment,
  extra: (look) => [look.tileColor, look.metalColor],
  wave: 3.6,
  uniforms: ({ scene: { settings: look, palette } }) => ({
    // What is the colour of text in the dark is the colour of the page in the light, so that a mirror
    // is pale in both.
    ...Object.fromEntries(
      [look.tileColor, look.metalColor].map((name, i) => [
        i ? "uMetal" : "uSky",
        (name === "foreground" && !palette.dark
          ? palette.ground
          : (palette.colors.at(i - 2) ?? palette.text)
        ).map((channel) => channel / 255),
      ]),
    ),
    uTile: [look.tileSize / 12, look.gap, look.roundness, look.bevel],
    uLean: [look.scatter, look.tileTilt, (look.rotation * Math.PI) / 180, look.sheen],
    uFold: [look.swirl, look.ripple, look.bands, look.softness],
    uMore: [
      look.glitter,
      ["full", "warm", "cool", "pearl"].indexOf(look.range),
      ["none", "glyphs", "dots"].indexOf(look.print),
      look.printSize,
    ],
  }),
};

/** Draws the mosaic style, or nothing without WebGL2. */
export const createMosaic = spectrumPainter(mosaic);
