// Draws the relief with WebGL2 in two passes. The first works out the light on the surface once
// for each mark, into a small picture with one pixel a mark; the second draws the marks from it.
// So the surface can be rich and still cost little, however large the box is.
import {
  type BackgroundPainter,
  type BackgroundScene,
  cardPace,
  clamp,
  pictureOf,
  pixelRatio,
  shaderKit,
  shaderPicture,
  shaderProgram,
  shaderSurface,
  shaderUniforms,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { PulliReliefLook } from "./styles";

const trailLength = 24;
const ringCount = 4;

// The light at each mark: red is how lit it is, green how much of the second colour it takes, blue how
// much of the fourth up to a half and how far it has swollen above that, and alpha how far it leans.
// Places are in box heights from the middle, up is up. uGrid is a cell's width and height and the
// grid's corner, in canvas pixels. The surface's own engine gives look(), which looks at the place c
// and sets tone and crest; slope is how far the pointer and the rings tip the surface there.
const surfaceKit = `${shaderKit}
uniform sampler2D uSoft;
uniform int uShading, uFade, uEffect;
uniform vec3 uMore, uRing;
uniform vec4 uGrid, uShape, uView, uLamp, uMove, uHand, uTrail[${trailLength}], uRings[${ringCount}];
uniform float uTones, uWord, uFadeSize, uStart;
vec2 c, p, seed, lampWay, slope = vec2(0);
float wide, size, odd, passing = 0.0, swollen = 0.0, tone = 0.0, crest = 0.0, air = 1.0;
`;

// The pointer's wake and the rings come first, then the word the surface flows round, then the
// surface itself, then what the pointer adds, the tones a shading prints, the fade at the edges and
// the entrance: even, faint marks from the middle out, with the surface rising close behind.
const surfaceMain = `
void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 at = (gl_FragCoord.xy * uGrid.xy + uGrid.zw) / uResolution;
  wide = uResolution.x / uResolution.y;
  p = (at - 0.5) * vec2(wide, 1);
  p.x *= 1.0 - 2.0 * uMirror;
  odd = hash(cell + 0.5);
  lampWay = vec2(sin(uLamp.x), cos(uLamp.x));

  vec2 lying = vec2(1, LIE + uView.x);
  vec2 off = p - uHand.xy;
  float close = uHand.z * exp(-dot(off, off) / (uHand.w * uHand.w));
  for (int i = 0; i < ${trailLength}; i++) {
    vec4 one = uTrail[i];
    if (one.w <= 0.0) continue;
    vec2 d = (p - one.xy) * lying;
    float far = length(d) + 1e-4;
    if (uEffect == 1) {
      float x = (far - one.z * 0.17) / (uHand.w * 0.36);
      float wave = exp(-x * x) * cos(x * 2.6) * one.w;
      slope += d / far * wave;
      passing += wave * (0.6 + 0.5 * dot(d / far, lampWay));
    } else passing = max(passing, one.w * exp(-far * far / (uHand.w * uHand.w)));
  }
  for (int i = 0; i < ${ringCount}; i++) {
    vec4 one = uRings[i];
    if (one.w <= 0.0) continue;
    vec2 d = (p - one.xy) * lying;
    float far = length(d) + 1e-4;
    float x = (far - one.z * 0.55 * uRing.x) / (0.075 * uRing.y);
    float wave = exp(-x * x) * one.w * uRing.z;
    slope += d / far * wave * cos(x * 1.8);
    swollen += max(0.0, wave * cos(x * 3.4) * (0.75 + 0.35 * dot(d / far, lampWay)));
  }
  if (uEffect == 1) passing = clamp(passing * 0.5, 0.0, 1.0);
  swollen = min(swollen, 1.5);
  slope *= 1.6;

  c = uHand.xy + turned(uMove.z * 3.0 * close) * off - slope * 0.02;
  float word = 0.0;
  if (uWord > 0.5) {
    vec2 on = vec2(at.x, 1.0 - at.y);
    word = texture(uSoft, on).a;
    vec2 e = vec2(0.02 / wide, 0.02);
    vec2 rise = vec2(texture(uSoft, on + vec2(e.x, 0)).a - texture(uSoft, on - vec2(e.x, 0)).a,
      texture(uSoft, on - vec2(0, e.y)).a - texture(uSoft, on + vec2(0, e.y)).a);
    c -= rise * 0.16;
    slope -= rise * 1.5;
  }
  seed = 40.0 * vec2(hash(vec2(uMore.z, 3.1)), hash(vec2(uMore.z, 7.7)));
  size = uShape.x;
  look();
  tone = (tone - 0.42) * uLamp.z / 1.2 + 0.42 + uLamp.w * 0.7;
  tone = max(tone, 0.5 * smoothstep(0.02, 0.3, word));
  if (uEffect == 1 || uEffect == 2) {
    tone += passing * (0.45 + 0.5 * tone);
    crest = max(crest, passing);
  } else if (uEffect == 4) tone *= 1.0 - min(1.0, passing * 1.7);
  tone += swollen * 0.6;
  crest = max(crest, swollen);
  tone *= 1.0 + uMore.y * 0.9 * sin(uTime * (1.2 + odd) + odd * 40.0);
  tone = clamp(tone, 0.0, 1.0);

  if (uShading > 0) {
    float pass = odd;
    if (uShading == 1) {
      vec2 b = floor(cell * 0.5);
      pass = 0.25 * fract(b.x * 0.5 + b.y * b.y * 0.75) + fract(cell.x * 0.5 + cell.y * cell.y * 0.75) + 0.03;
    } else if (uShading == 2) pass = (mod(cell.y, 4.0) + 0.5) / 4.0;
    else if (uShading == 3) {
      vec2 d = mod(vec2(cell.x + cell.y, cell.x - cell.y), 6.0);
      pass = (min(d.x, d.y) + 0.5) / 6.0;
    }
    tone = floor(tone * (uTones - 1.0) + pass) / (uTones - 1.0);
  }
  vec2 rim = 0.5 - abs(at - 0.5);
  float edge = 1.0;
  if (uFade == 1) edge = min(rim.x * wide, rim.y);
  else if (uFade == 2) edge = length(p / vec2(max(1.0, wide * 0.8), 1)) * 1.1;
  else if (uFade > 2) edge = uFade == 3 ? 1.0 - at.y : at.y;
  if (uFade > 0) tone *= smoothstep(0.0, 0.02 + uFadeSize * (uFade == 1 ? 0.5 : 1.0), edge);
  float front = 2.0 * (uStart - length(p) / length(vec2(wide, 1)));
  float risen = smoothstep(0.15, 0.95, front);
  tone = mix(0.16 * smoothstep(0.0, 0.2, front), tone, risen);
  crest *= risen;
  if (uEffect == 3) swollen += passing * 0.9;
  float patched = smoothstep(0.5, 0.66, noise(p * 1.6 / size + seed + uTime * 0.04));
  float tip = uMove.w * clamp(off.x / uHand.w, -1.0, 1.0) * pow(close, 0.2);
  outColor = vec4(tone * (1.0 - 0.9 * smoothstep(0.35, 0.75, word)), clamp(crest, 0.0, 1.0), uEffect == 3 && swollen > 0.06 ? 0.5 + 0.5 * min(swollen, 1.0) : 0.49 * patched, 0.5 + 0.5 * tip);
}`;

// The marks. uMark is the kind, where 8 mixes circles, squares and triangles; uForm is size, roundness,
// variety and growth; uFinish is opacity, grain, glow and how many glyphs there are. A line runs on
// through its cells, so its width changes smoothly, and a glyph is the denser the more lit its place.
// The soft light between the marks is the same small picture seen out of focus.
const markShader = `${shaderKit}
uniform sampler2D uField, uWordCut, uGlyphs;
uniform int uMark;
uniform vec4 uGrid, uForm, uFinish;
uniform vec2 uCells;
uniform float uWord, uLean, uShaded;
float boxed(vec2 p, vec2 b, float r) {
  r *= min(b.x, b.y);
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
float pointed(vec2 p, float s, float r) {
  p.y += s * 0.22;
  s *= 1.0 - 0.3 * r;
  p.x = abs(p.x);
  return max(p.x * 0.866 + p.y * 0.5 - s * 0.52, -p.y - s * 0.52) - s * 0.3 * r;
}
float covered(vec2 d, vec4 f, vec2 cell) {
  float t = f.r;
  if (t < 0.012) return 0.0;
  float odd = hash(cell + 3.7);
  float grown = max(0.0, f.b - 0.5) * 2.0;
  float s = 0.5 * uGrid.x * uForm.x * pow(t, uForm.w * 0.6) * (1.0 - uForm.z * 0.75 * odd) * (1.0 + 0.55 * grown);
  int kind = uMark;
  if (kind == 8) {
    kind = odd < 0.36 ? 0 : odd < 0.68 ? 2 : 3;
    if (kind == 3 && fract(odd * 37.0) < 0.5) d.y = -d.y;
  }
  float far;
  if (kind == 0) far = length(d) - s;
  else if (kind == 1) {
    float lean = (f.a - 0.5) * 2.0;
    d = turned(-lean * 1.1) * d;
    far = boxed(d, vec2(s * 0.5, s * uGrid.y / uGrid.x), uForm.y);
  } else if (kind == 2) far = boxed(d, vec2(s), uForm.y);
  else if (kind == 3) far = pointed(d, s * 1.35, uForm.y);
  else if (kind == 4) far = (abs(d.x) + abs(d.y) - s * 1.1 * (1.0 - 0.25 * uForm.y)) * 0.707 - s * 0.18 * uForm.y;
  else if (kind == 5) far = min(boxed(d, vec2(s, s * 0.32), uForm.y), boxed(d, vec2(s * 0.32, s), uForm.y));
  else if (kind == 6) far = abs(length(d) - s * 0.78) - s * 0.22;
  else far = abs(d.y) - s;
  return clamp(0.5 - far, 0.0, 1.0);
}
void main() {
  vec2 at = (gl_FragCoord.xy - uGrid.zw) / uGrid.xy;
  vec2 cell = floor(at);
  vec2 d = (fract(at) - 0.5) * uGrid.xy;
  vec4 f = texelFetch(uField, ivec2(cell), 0);
  float ink;
  if (uMark == 9) {
    float which = floor(clamp(f.r, 0.0, 0.999) * uFinish.w);
    vec2 in1 = clamp(d / uGrid.xy / max(uForm.x, 0.1) + 0.5, 0.0, 1.0);
    ink = f.r < 0.02 ? 0.0 : texture(uGlyphs, vec2((which + in1.x) / uFinish.w, 1.0 - in1.y)).a;
  } else if (uMark == 7) {
    f = texture(uField, vec2(at.x, cell.y + 0.5) / uCells);
    ink = covered(d, f, vec2(0, cell.y));
  } else {
    ink = covered(d, f, cell);
    if (uMark == 1 && uLean > 0.0)
      for (float i = -1.0; i < 2.0; i += 2.0) {
        vec4 next = texelFetch(uField, ivec2(cell) + ivec2(i, 0), 0);
        float more = covered(d - vec2(i * uGrid.x, 0), next, cell + vec2(i, 0));
        if (more > ink) { ink = more; f = next; }
      }
  }
  float alpha = ink * mix(f.r, 1.0, min(1.0, uForm.w * 1.15)) * smoothstep(0.0, 0.12, f.r);
  if (uShaded > 0.5 || uMark == 9) alpha = ink * mix(0.35 + 0.65 * f.r, 1.0, uForm.w);
  if (uFinish.z > 0.0) {
    float soft = texture(uField, at / uCells).r;
    alpha = max(alpha, uFinish.z * 0.55 * soft * soft);
  }
  if (uWord > 0.5) alpha *= 1.0 - texture(uWordCut, vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uResolution).a;
  if (alpha < 0.004) {
    outColor = vec4(0);
    return;
  }
  vec3 hue = mix(uColors[2], uColors[0], smoothstep(0.1, 0.6, f.r));
  hue = mix(hue, uColors[3], f.b < 0.5 ? f.b * 2.0 : 0.0);
  hue = mix(hue, uColors[1], f.g);
  alpha *= 1.0 + 1.4 * uFinish.y * (hash(gl_FragCoord.xy + floor(uTime * 12.0) * 7.3) - 0.5);
  show(hue, alpha * uFinish.x);
}`;

const marks = [
  "pulli",
  "slat",
  "square",
  "triangle",
  "diamond",
  "plus",
  "ring",
  "line",
  "shapes",
  "glyph",
];
const shadings = ["none", "dots", "lines", "crosshatch", "speckle"];
const fades = ["none", "edges", "center", "top", "bottom"];
const effects = ["none", "stir", "light", "swell", "clear"];

type Scene = BackgroundScene<PulliReliefLook>;

/** The moment the still frame holds. */
const rest = 14;
const start = () => ({
  time: rest,
  age: 0,
  travelled: 0,
  wait: 0,
  sent: 0,
  x: 0,
  y: 0,
  near: 0,
  trail: [] as { x: number; y: number; age: number; heat: number }[],
  rings: [] as { x: number; y: number; age: number }[],
});
type Moment = ReturnType<typeof start>;

/**
 * Draws the marks over the surface whose shader `look` is, or nothing without WebGL2. `lying` is how
 * far the rings on it are pressed flat.
 */
export const pulliRelief = (
  canvas: HTMLCanvasElement,
  look: string,
  lying = 1,
): BackgroundPainter<PulliReliefLook> | undefined => {
  const surface = shaderSurface(canvas, markShader);
  const gl = canvas.getContext("webgl2");
  const light = gl
    ? shaderProgram(gl, surfaceKit + look + surfaceMain.replace("LIE", lying.toFixed(1)))
    : undefined;
  if (!surface || !gl || !light) return undefined;
  const pace = cardPace<PulliReliefLook>(canvas);
  let moment = start();

  /** Pictures of the marks' light, the word and the glyphs, each kept until what it shows changes. */
  const buffer = gl.createFramebuffer();
  const pictures = new Map<number, { key: string; texture?: WebGLTexture | undefined }>();
  const picture = (unit: number, key: string, make: () => HTMLCanvasElement) => {
    const kept = pictures.get(unit);
    if (kept?.key === key) return;
    if (kept?.texture) gl.deleteTexture(kept.texture);
    const texture = shaderPicture(gl, unit, make());
    pictures.set(unit, { key, texture });
    // The first is the one the surface is drawn to, a pixel a mark.
    if (unit === 0 && texture) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
  };
  const write = (
    pen: CanvasRenderingContext2D,
    font: string,
    text: string,
    x: number,
    y: number,
  ) => {
    Object.assign(pen, { font, textAlign: "center", textBaseline: "middle" });
    pen.fillText(text, x, y);
  };

  const prepare = ({ settings, width, height, rtl }: Scene) => {
    const family = canvas.isConnected ? getComputedStyle(canvas).fontFamily : "sans-serif";
    const { cutout, cutoutSize, characters } = settings;
    const word = (wide: number) =>
      pictureOf(width, height, wide / width, (pen) => {
        const font = (px: number) => `800 ${px}px ${family}`;
        pen.font = font(100);
        const size = Math.min(
          (width * cutoutSize * 100) / Math.max(1, pen.measureText(cutout).width),
          height * 0.8,
        );
        pen.direction = rtl ? "rtl" : "ltr";
        write(pen, font(size), cutout, width / 2, height / 2);
      });
    const key = cutout && [cutout, cutoutSize, width, height, family, rtl].join();
    // Out of focus for the surface to flow round, and sharp for the marks to leave empty.
    picture(1, key, () => word(72));
    picture(2, key, () => word(cutout ? 1600 : 1));
    const letters = [...(characters || ".")];
    picture(3, characters, () =>
      pictureOf(letters.length * 48, 48, 1, (pen) => {
        for (const [i, letter] of letters.entries())
          write(pen, "700 62px ui-monospace, monospace", letter, i * 48 + 24, 25);
      }),
    );
  };

  const ring = (x: number, y: number) => {
    const last = moment.rings.at(-1);
    // The oldest gives way, so quick clicks never pile up into a flash.
    if (!last || last.age > 0.35)
      moment.rings = [...moment.rings, { x, y, age: 0 }].slice(-ringCount);
  };
  /** A place in the box as the shader has it: from the middle, in box heights, up is up. */
  const placed = (x: number, y: number, { width, height, rtl }: Scene) =>
    [((rtl ? width - x : x) - width / 2) / height, 0.5 - y / height] as const;

  const draw = (scene: Scene) => {
    const { settings: look, palette, still, coarse, width, height, ratio } = scene;
    const now: Moment = still ? start() : moment;
    // A touch screen has cells twice as large: a quarter as many marks of the same picture.
    const across = Math.max(2, Math.round(look.cell * ratio * (coarse ? 2 : 1)));
    const down = look.mark === "slat" ? Math.round(across * look.markHeight) : across;
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    const [columns, rows] = [Math.ceil(w / across), Math.ceil(h / down)];
    // Whole canvas pixels, so no row of marks is softer than the next.
    const grid = [across, down, (w - columns * across) >> 1, (h - rows * down) >> 1];
    const turns = Math.PI / 180;
    const list = (all: number[][], length: number) =>
      Array.from({ length }, (_, i) => all[i] ?? [0, 0, 0, 0]).flat();
    const begun = still || !look.entrance ? 1 : clamp(now.age / look.entranceTime, 0, 1);
    if (pictures.size === 0) prepare(scene);
    picture(0, `${columns} ${rows}`, () => pictureOf(columns, rows, 1, () => {}));
    // The small picture is written here, so nothing may read it: unit 0 rests on another.
    const bind = (unit: number, from = unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, pictures.get(from)?.texture ?? null);
    };
    for (const unit of [1, 2, 3]) bind(unit);
    bind(0, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.viewport(0, 0, columns, rows);
    const shared = {
      uResolution: [w, h],
      uTime: now.time,
      uGrid: grid,
      uWord: look.cutout ? 1 : 0,
    };
    light.set({
      ...shared,
      uMirror: scene.rtl ? 1 : 0,
      uSoft: 1,
      uShading: shadings.indexOf(look.shading),
      uFade: fades.indexOf(look.fade),
      uEffect: effects.indexOf(look.pointerEffect),
      uShape: [look.scale, look.height, look.crest, look.detail],
      uView: [
        look.recede,
        Math.tan(look.tiltX * turns) * 0.9,
        Math.tan(look.tiltY * turns) * 0.45,
        look.haze,
      ],
      uLamp: [look.lightAngle * turns, look.shine, look.contrast, look.brightness],
      uMore: [look.density, look.twinkle, look.seed],
      uMove: [look.direction * turns, now.travelled, look.swirl, look.lean],
      uHand: [now.x, now.y, now.near * look.pointerPull, look.pointerSize / height],
      uTrail: list(
        [
          ...now.trail.map(({ x, y, age, heat }) => [
            x,
            y,
            age,
            heat * Math.exp((-age / (look.trail + 0.05)) * 1.4) * look.pointerPull * 1.6,
          ]),
          [now.x, now.y, 0, now.near * look.pointerPull * 0.9],
        ],
        trailLength,
      ),
      uRings: list(
        now.rings.map(({ x, y, age }) => [x, y, age, Math.exp(-age * 0.55) * Math.min(1, age * 8)]),
        ringCount,
      ),
      uRing: [look.ringSpeed, look.ringWidth, look.ringStrength],
      uFadeSize: look.fadeSize,
      uStart: begun,
      uTones: look.tones,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    bind(0);
    surface.set({
      ...shaderUniforms(scene),
      ...shared,
      uField: 0,
      uWordCut: 2,
      uGlyphs: 3,
      uDark: palette.dark ? 1 : 0,
      uColors: palette.colors.slice(0, 4).flatMap((color) => color.map((part) => part / 255)),
      uMark: marks.indexOf(look.mark),
      uForm: [look.markSize, look.roundness, look.sizeVariety, look.growth],
      uFinish: [look.opacity, look.grain, look.glow, Math.max(1, [...look.characters].length)],
      uCells: [columns, rows],
      uLean: look.lean,
      uShaded: look.shading === "none" ? 0 : 1,
    });
    surface.draw();
  };

  return {
    ownQuiet: true,
    writes: true,
    // However slow the card, a mark keeps four pixels across, so it stays a mark.
    detail: ({ cell }) => Math.max(pace.share(), Math.min(1, 4 / (cell * pixelRatio()))),
    colors: ({ color1, color2, color3, color4 }) =>
      [color1, color2, color3, color4].map((color) =>
        tokenColor(color === "none" ? color1 : color),
      ),
    ready: (settings) => pace.ready(settings, draw),
    prepare,
    advance(seconds, scene) {
      const { settings: look, pointer, width, height } = scene;
      pace.feel(seconds);
      moment.time += seconds * look.speed;
      moment.travelled += seconds * look.speed * look.drift * 0.12;
      moment.age += seconds;
      const here = look.pointerEffect !== "none" && pointer.inside;
      if (here) {
        const [x, y] = placed(pointer.x, pointer.y, scene);
        const follow = moment.near < 0.02 ? 1 : 1 - Math.exp(-seconds * 18);
        moment.x += (x - moment.x) * follow;
        moment.y += (y - moment.y) * follow;
        const last = moment.trail.at(-1);
        if (
          !last ||
          Math.hypot(moment.x - last.x, moment.y - last.y) > (0.36 * look.pointerSize) / height
        )
          moment.trail = [
            ...moment.trail,
            { x: moment.x, y: moment.y, age: 0, heat: moment.near },
          ].slice(1 - trailLength);
      }
      moment.near += ((here ? 1 : 0) - moment.near) * (1 - Math.exp(-seconds * 6));
      const older = <T extends { age: number }>(list: T[], most: number) =>
        list.map((one) => ({ ...one, age: one.age + seconds })).filter(({ age }) => age < most);
      moment.trail = older(moment.trail, look.trail * 2);
      moment.rings = older(moment.rings, 6);
      moment.wait += seconds;
      if (look.autoRing > 0 && moment.wait > look.autoRing) {
        moment.wait = 0;
        moment.sent++;
        const turn = moment.sent * 2.4;
        ring((Math.cos(turn) * 0.32 * width) / height, Math.sin(turn) * 0.3);
      }
    },
    draw,
    press(x, y, scene) {
      if (scene.settings.clickRing) ring(...placed(x, y, scene));
      return false;
    },
    save: () => structuredClone(moment),
    restore(saved) {
      moment = { ...moment, ...structuredClone(saved as Moment) };
    },
    release() {
      for (const { texture } of pictures.values()) if (texture) gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
      light.release();
      surface.release();
    },
  };
};
