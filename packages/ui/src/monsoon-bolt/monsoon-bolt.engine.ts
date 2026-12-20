// One jagged, forking bolt. Its path is worked out piece by piece on the graphics card, each piece a
// rounded stroke that keeps only the brightest light where two meet, so the corners stay sharp. The
// strokes are drawn on a sheet of their own and then coloured: a white-hot line, its close glow, and
// torn smoke round it.
import { shaderProgram } from "../../lib/background/background";
import {
  bindSheets,
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
  makeSheet,
  noiseKit,
  type Sheet,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { MonsoonBoltLook } from "./styles";

/** The pieces of a bolt, of a branch and of the smoke, and the most branches one bolt can have. */
const [long, short, rough] = [128, 30, 16];

// uShape: spread, jitter, thickness, size. uPlace: lean, offset, bolts, how far it has grown.
// uKind: 0 bolts, 1 branches, 2 those that reach for the pointer, 3 clicks, 4 their branches;
// then the same for the smoke, the pieces in one path, the branches each bolt has, and how many
// seconds a click takes to come up.
const place = `${lightKit}${noiseKit}uniform vec4 uShape, uPlace;
uniform vec4 uKind;
out vec4 vStroke;
out vec3 vPower;
int path;
float own(int n, int lap) { return rnd(ivec3(path * 17 + n, lap, int(uSeed) + 5)); }
float wide() { return uResolution.x / uResolution.y; }
// How far off the straight way a path is at x: broken lines at five sizes, from wide swerves to fine
// kinks, each corner of which crawls to a new place in its own time.
float jag(float x, int salt, int sizes) {
  float sum = 0.0, size = 0.5, often = 2.7;
  for (int i = 0; i < sizes; i++) {
    float at_ = x * often + float(salt) * 3.7;
    float cell = floor(at_);
    vec2 ends;
    for (int e = 0; e < 2; e++) {
      ivec3 id = ivec3(int(cell) + e, salt * 31 + i, int(uSeed));
      float clock = uTime * (0.22 + 0.1 * float(i)) + rnd(id + 900) * 7.0;
      float turn = floor(clock), part = fract(clock);
      ends[e] = mix(rnd(id + ivec3(0, 0, int(turn) * 13)), rnd(id + ivec3(0, 0, int(turn) * 13 + 13)), part * part * (3.0 - 2.0 * part));
    }
    sum += (mix(ends.x, ends.y, at_ - cell) * 2.0 - 1.0) * size;
    size *= 0.5;
    often *= 2.35;
  }
  return sum;
}
vec2 bolt(int b, float s, int sizes) {
  float from = uPlace.z > 1.5 ? (float(b) / (uPlace.z - 1.0) - 0.5) * uShape.x * 0.8 : 0.0;
  float far = 1.04 * uShape.w;
  vec2 p = vec2(0.5 * wide() + (uPlace.y + from) * wide(), -0.02);
  vec2 way = vec2(sin(uPlace.x), cos(uPlace.x));
  p.x -= way.x * 0.5 * far;
  p += way * far * s / max(way.y, 0.3) * mix(1.0, way.y, 0.5);
  // It wavers more the further it has come, and here and there it runs back up a little.
  p += vec2(way.y, -way.x) * uShape.y * 0.78 * jag(s, b * 3 + 1, sizes) * (0.6 + 0.4 * s);
  p += way * uShape.y * 0.1 * jag(s * 2.3, b * 3 + 2, sizes);
  float d = (p.y - uPointer.y) / (0.28 * uReach / 0.2);
  p.x += (uPointer.x - p.x) * exp(-d * d) * min(uPointer.z, 1.4) * 0.5 * exp(-abs(uPointer.x - p.x) * 0.9);
  return p;
}
vec2 turned(vec2 d, float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)) * d; }
// Where the branch is at u, from 0 where it splits off to 1 where it dies out. Its light in power.
vec2 branch(int which, float u, out float power) {
  int each = int(uKind.z);
  int b = which / (each * 2), k = which % (each * 2);
  bool fork = k >= each;
  k = k % each;
  path = b * 40 + k;
  // Each grows, fades and comes again elsewhere, never two at once.
  float clock = uTime * (0.09 + 0.05 * own(1, 0)) + own(2, 0);
  int lap = int(floor(clock));
  float life = fract(clock);
  power = smoothstep(0.0, 0.3, life) * smoothstep(1.0, 0.7, life);
  float s = 0.1 + 0.72 * (float(k) + own(3, lap)) / float(each);
  float side = own(4, lap) < 0.5 ? -1.0 : 1.0;
  float reach_ = (0.18 + 0.3 * own(5, lap)) * (1.15 - 0.6 * s) * mix(0.6, 1.0, power);
  vec2 from = bolt(b, s, 5);
  vec2 way = turned(vec2(0, 1), -side * (0.45 + 0.7 * own(6, lap)) - uPlace.x);
  vec2 across = vec2(-way.y, way.x);
  int salt = path * 5 + 50 + lap;
  float crook = uShape.y * 0.75 * reach_;
  if (fork) {
    float start = 0.25 + 0.35 * own(7, lap);
    from += way * reach_ * start + across * crook * jag(start * 0.9, salt, 4) * start * 1.6;
    way = turned(way, side * (own(8, lap) < 0.5 ? -0.75 : 0.65));
    across = vec2(-way.y, way.x);
    reach_ *= 0.55;
    salt += 2;
    power *= 0.6;
  }
  if (from.y > uPlace.w * 1.1) power = 0.0;
  return from + way * reach_ * u + across * crook * jag(u * 0.9, salt, 4) * u * 1.6;
}
// The branches that reach for the pointer.
vec2 reaching(int k, float u, out float power) {
  path = 300 + k;
  float s = clamp((uPointer.y / uShape.w) - 0.1 - 0.1 * float(k), 0.02, 0.96);
  vec2 from = bolt(0, s, 5);
  vec2 to = uPointer.xy + (vec2(own(1, 0), own(2, 0)) - 0.5) * 0.22 * float(k) - from;
  float far = length(to);
  to *= min(1.0, 0.5 / max(far, 1e-3));
  power = min(uPointer.z, 1.0) * smoothstep(1.1, 0.35, far);
  vec2 across = vec2(-to.y, to.x);
  return from + to * u * power + across * uShape.y * 0.8 * jag(u, 400 + k, 4) * u * 1.3;
}
// A clicked bolt ends where the click was.
vec2 struck(int k, float s, int sizes) {
  vec3 w = uWaves[k];
  int salt = 500 + int(w.x * 91.0) + int(w.y * 57.0);
  vec2 from = vec2(mix(0.5 * wide(), w.x, 0.8) + 0.3 * (rnd(ivec3(salt, 1, 2)) - 0.5), -0.02);
  vec2 p = mix(from, w.xy, s);
  p.x += uShape.y * 0.5 * jag(s, salt, sizes) * min(1.0, (1.0 - s) * 6.0) * (0.4 + w.y);
  p.y += uShape.y * 0.05 * jag(s * 2.3, salt + 1, sizes) * (1.0 - s);
  return p;
}
void main() {
  int steps = int(uKind.y);
  // The strokes are parts of one long strip, joined where it has no width: a processor draws that
  // far faster than as many small ones.
  int stroke = gl_VertexID / 6, turn = clamp(gl_VertexID % 6 - 1, 0, 3);
  int piece = stroke % steps, which = stroke / steps;
  bool smoke = uKind.x > 4.5;
  int kind = int(uKind.x) % 5;
  int sizes = smoke ? 3 : 5;
  vec2 a, b, c;
  float s = float(piece) / float(steps), e = float(piece + 1) / float(steps), f = float(piece + 2) / float(steps);
  float power = 1.0, thick;
  if (kind == 0) {
    a = bolt(which, s, sizes); b = bolt(which, e, sizes); c = bolt(which, f, sizes);
    // Thickest in its middle, and fine toward its end.
    thick = (0.5 + 0.75 * sin(3.1416 * pow(s, 0.75))) * mix(1.0, 0.5, s);
    power = (which > 0 ? 0.75 : 1.0) * smoothstep(0.0, 0.12, uPlace.w * 1.12 - s);
    if (uShape.w < 0.98) power *= smoothstep(1.0, 0.8, s);
  } else if (kind == 1) {
    a = branch(which, s, power); b = branch(which, e, power);
    thick = 0.42 * (1.0 - 0.8 * s);
    power *= 0.85 * pow(1.0 - s, 0.7);
  } else if (kind == 2) {
    a = reaching(which, s, power); b = reaching(which, e, power);
    thick = 0.5 * (1.0 - 0.75 * s);
    power *= 0.85 * pow(1.0 - s, 0.7);
  } else {
    a = struck(which, s, sizes); b = struck(which, e, sizes); c = struck(which, f, sizes);
    float age = uWaves[which].z;
    // It brightens over about a third of a second, or longer when it is so bright
    // that it would be at its full light early, and fades slowly, so it never flashes.
    power = age > 0.0 ? smoothstep(0.0, uKind.w, age) * exp(-1.5 * max(age - uKind.w, 0.0)) * smoothstep(2.6, 2.0, age) : 0.0;
    // Only three are kept. The oldest goes out before a fourth can take its place,
    // which is half a second at the soonest, so it's never cut off while it's bright.
    if (which == 0 && uWaves[2].z > 0.0) power *= smoothstep(0.48, 0.0, uWaves[2].z);
    thick = 0.65 + 0.5 * sin(3.1416 * pow(s, 0.8));
  }
  float w = max(uPx * 1.5 * uShape.z * thick, 0.35);
  float spill = uPx * 5.0 * (0.4 + 0.6 * thick) * (0.5 + 0.5 * uShape.z);
  float room = smoke ? 0.14 * uResolution.y : w + 2.6 * spill + 1.0;
  float bent = 0.0;
  if (smoke) {
    // Brighter at the bends.
    vec2 m = normalize(b - a + 1e-5), n = normalize(c - b + 1e-5);
    bent = clamp(1.3 * (1.0 - dot(m, n)), 0.0, 1.0);
    power *= 0.35 + 0.65 * bent;
  }
  vec2 A = a * uResolution.y, B = b * uResolution.y;
  vec2 d = B - A;
  float len = max(length(d), 1e-3);
  d /= len;
  vec2 corner = vec2(turn / 2, turn % 2);
  vec2 q = vec2(mix(-room, len + room, corner.x), (corner.y * 2.0 - 1.0) * room);
  vStroke = vec4(q, len, w);
  vPower = vec3(power, spill, smoke ? room : 0.0);
  vec2 p = A + d * q.x + vec2(-d.y, d.x) * q.y;
  if (power <= 0.003) p = vec2(-9e4);
  gl_Position = vec4(p.x / uResolution.x * 2.0 - 1.0, 1.0 - p.y / uResolution.y * 2.0, 0, 1);
}`;

const stroke = `${lightFragment}
in vec4 vStroke;
in vec3 vPower;
void main() {
  float x = length(vec2(max(max(-vStroke.x, vStroke.x - vStroke.z), 0.0), vStroke.y));
  if (vPower.z > 0.0) {
    float far = max(1.0 - x / vPower.z, 0.0);
    o = vec4(0, 0, far * far * vPower.x, 1);
    return;
  }
  float line = clamp(vStroke.w + 0.5 - x, 0.0, 1.0) * min(2.0 * vStroke.w, 1.0);
  float near = max(x - vStroke.w, 0.0) / vPower.y;
  o = vec4(line * vPower.x, exp(-near * near) * vPower.x, 0, 1);
}`;

const color = `${lightFragment}${noiseKit}uniform sampler2D uField;
uniform vec4 uLight;
void main() {
  vec4 f = texelFetch(uField, ivec2(gl_FragCoord.xy), 0);
  float smoke = 0.0;
  if (f.b > 0.004) {
    // Torn wisps that rise slowly.
    vec2 p = at() * 5.5 + vec2(0, uTime * 0.12);
    vec2 bent = vec2(soft(p * 1.3, 1), soft(p * 1.3 + 4.0, 2)) * 1.7;
    float n = 0.5 * soft(p * 1.6 + bent, 3) + 0.3 * (1.0 - abs(2.0 * soft(p * 3.4 + bent * 1.8, 4) - 1.0)) + 0.2 * soft(p * 9.0 + bent * 2.0, 5);
    smoke = smoothstep(0.5, 0.82, n + 0.16 * f.b) * (0.35 + 0.65 * n) * f.b * 2.0;
  }
  // However strong it is, the smoke never burns out into a white patch that hides the line.
  smoke = 0.75 * (1.0 - exp(-1.5 * uLight.y * smoke));
  float light = (f.r * 1.15 + 0.5 * f.g + smoke) * uLight.x;
  float hot = clamp(f.r * 1.1 + 0.25 * f.g * f.g, 0.0, 1.0);
  vec3 hue = uColors[0];
  if (uDark > 0.5) o = vec4(mix(hue, vec3(1), hot) * light, 1);
  else {
    float a = 1.0 - exp(-2.0 * light);
    o = vec4(mix(hue, hue * 0.4, hot) * a, a);
  }
}`;

const paintBolt = (gl: WebGL2RenderingContext) => {
  const strokes = shaderProgram(gl, stroke, place);
  const inks = shaderProgram(gl, color);
  if (!strokes || !inks) return undefined;
  let field: Sheet | undefined;
  return {
    colors: (look: MonsoonBoltLook) => [tokenColor(look.color)],
    paint({ now, scene, use, cover, sheet }: LightFrame<MonsoonBoltLook>) {
      const { settings: look, still } = scene;
      if (field?.width !== sheet.width || field.height !== sheet.height) {
        field?.release();
        field = makeSheet(gl, sheet.width, sheet.height);
      }
      // It comes down from the top, easing out.
      const grown = still || !look.entrance ? 1 : 1 - (1 - Math.min(1, now.age / 1.6)) ** 2;
      const shape = {
        uShape: [look.spread, look.jitter, look.thickness, look.size],
        uPlace: [(look.angle * Math.PI) / 180, look.offsetX, look.bolts, grown],
      };
      gl.bindFramebuffer(gl.FRAMEBUFFER, field.buffer);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.blendEquation(gl.MAX);
      const rise = 0.4 * Math.max(1, look.brightness);
      const draw = (kind: number, steps: number, paths: number) => {
        if (paths === 0) return;
        use(strokes, { ...shape, uKind: [kind, steps, Math.max(1, look.branches), rise] });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, steps * paths * 6);
      };
      const struck = now.waves.length;
      if (look.glow > 0) {
        draw(5, rough, look.bolts);
        draw(8, rough, struck);
      }
      draw(0, long, look.bolts);
      draw(1, short, look.branches * 2 * look.bolts);
      if (now.near > 0.01) draw(2, short, 3);
      draw(3, long, struck);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
      bindSheets(gl, field.texture);
      // Two slow waves, together under one rise and fall a second.
      const wave = 0.5 + 0.3 * Math.sin(now.time * 2.1) + 0.2 * Math.sin(now.time * 3.4 + 1);
      use(inks, { uField: 0, uLight: [1 - 0.5 * look.waver * wave, look.glow * 1.2, 0, 0] });
      cover(sheet);
    },
    release() {
      field?.release();
      strokes.release();
      inks.release();
    },
  };
};

/**
 * Draws the bolt, or nothing without WebGL2. Two strikes a second at most, so that no place
 * they share ever flashes.
 */
export const createBolt = (canvas: HTMLCanvasElement) =>
  lightPainter<MonsoonBoltLook>(canvas, paintBolt, { rest: 20, wave: 2.6, gap: 0.5 });
