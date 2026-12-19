// What every style of the field shares: the sheet its glyphs are stamped from, the grid of cells
// that says which glyph shines where, the printing of that grid, and the word.
import {
  type BackgroundPainter,
  type BackgroundScene,
  clamp,
  pictureOf,
  type ShaderProgram,
  shaderPicture,
  shaderProgram,
  smooth,
} from "../../lib/background/background";
import {
  bindSheets,
  type LightFrame,
  lightFragment,
  lightKit,
  lightPainter,
  makeSheet,
  noiseKit,
  type Sheet,
  slips,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { GlyphFieldLook } from "./styles";

type Scene = BackgroundScene<GlyphFieldLook>;
type Values = Record<string, number | number[]>;
/** What a style adds to the field: how it draws a frame, and what it lets go of at the end. */
export interface GlyphStyle {
  paint(frame: LightFrame<GlyphFieldLook>, values: Values): void;
  release(): void;
}

/** Glyphs along each side of the sheet, and the pixels each has. */
const side = 8;
const tile = 64;
/** Seconds between one spelling of the word and the next. */
const wordSeconds = 14;

/** From the lightest to the heaviest, as they are drawn. */
const letters = "*/+=><?7¤1I%3JL4Y2&#VCF965PZT0XU§8OAD@SGKWREHBNMQ";

/** Draws one glyph in the middle of a tile: a step from empty to full, or a character. */
const stamp = (pen: CanvasRenderingContext2D, set: string, glyph: string, share: number) => {
  if (set === "dots") {
    pen.beginPath();
    pen.arc(tile / 2, tile / 2, tile * (0.07 + 0.34 * share), 0, Math.PI * 2);
    pen.fill();
  } else if (set === "blocks") {
    // A dot whose arms grow into a plus, and whose arms then widen into a full square.
    const long = tile * (0.16 + 0.6 * Math.min(1, share / 0.5));
    const wide = tile * (0.16 + 0.1 * share + 0.5 * Math.max(0, share * 2 - 1));
    for (const [w, h] of [
      [long, wide],
      [wide, long],
    ] as const)
      pen.fillRect((tile - w) / 2, (tile - h) / 2, w, h);
  } else pen.fillText(glyph, tile / 2, tile / 2, tile * 0.64);
};

/** The sheet of glyphs, from the lightest to the heaviest, and how many it has. */
const makeAtlas = (gl: WebGL2RenderingContext, set: string, family: string) => {
  const own = [...new Set(set === "letters" ? letters : set)].filter((one) => one.trim());
  const glyphs =
    set === "blocks" || set === "dots" ? Array(40).fill("") : own.slice(0, side * side);
  if (glyphs.length === 0) glyphs.push("·");
  const picture = pictureOf(side * tile, side * tile, 1, (pen) => {
    pen.fillStyle = "white";
    pen.font = `600 ${tile * 0.72}px ${family}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    for (const [i, glyph] of glyphs.entries()) {
      pen.save();
      pen.translate((i % side) * tile, Math.floor(i / side) * tile);
      pen.beginPath();
      pen.rect(0, 0, tile, tile);
      pen.clip();
      stamp(pen, set, glyph, i / Math.max(1, glyphs.length - 1));
      pen.restore();
    }
  });
  const texture = shaderPicture(gl, 0, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return { texture, count: glyphs.length };
};

/** `glyphAt(index, q, lod)` is how much of a glyph covers a place in its tile, from -0.5 to 0.5. */
export const glyphKit = `uniform sampler2D uAtlas;
uniform float uGlyphs;
float glyphAt(int i, vec2 q, float lod) {
  if (max(abs(q.x), abs(q.y)) > 0.49) return 0.0;
  return textureLod(uAtlas, (vec2(i % ${side}, i / ${side}) + q + 0.5) / ${side}.0, lod).a;
}
`;
// Works out every cell once a frame, on a sheet with a pixel for each: how bright it is, its place
// along the colours, its glyph and how much the pointer has stirred it. It reads the frame before,
// so light can linger and what is stirred can settle. A cell that gives its glyph as below 0 takes
// the one as heavy as its light. A stirred glyph turns into another several
// times a second.
const cellShader = (cell: string) => `${lightFragment}${noiseKit}
uniform sampler2D uBefore;
uniform vec2 uCells, uCell;
uniform vec4 uKeep, uOne, uTwo;
uniform float uTear, uReal, uGlyphs, uScale, uFlow, uTwinkle;
${cell}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(c) + 0.5 - 0.5 * uCells) * uCell + vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec4 old = texelFetch(uBefore, c, 0) * uKeep.x;
  vec2 d = p - uPointer.xy;
  float heat = uPointer.z * exp(-dot(d, d) / (uReach * uReach * 0.6));
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float far = (distance(p, uWaves[i].xy) - uWaves[i].z * 0.7) / 0.07;
    if (uTear == 1.0) far = distance(p, uWaves[i].xy) / 0.24;
    heat = max(heat, 1.3 * exp(-far * far - uWaves[i].z * 1.1));
  }
  heat = clamp(max(heat, old.a * uKeep.y - 0.004), 0.0, 1.0);
  vec4 s = cell(c, p, heat);
  s.x = clamp(max(s.x, old.r * uKeep.z - 0.004), 0.0, 1.0);
  if (s.z < 0.0) s.z = s.x;
  if (heat * uKeep.w > rnd(ivec3(c, 3)) * 0.9 + 0.08) s.z = rnd(ivec3(c, int(uReal * 9.0 + rnd(ivec3(c, 4)) * 9.0)));
  o = vec4(s.x, clamp(s.y, 0.0, 1.0), floor(clamp(s.z, 0.0, 0.999) * uGlyphs) / 255.0, heat);
}`;

// Prints the grid: each pixel finds its cell, and lays that cell's glyph in its light. `room` clears
// the field around the word. `torn` is what a click does: whole rows slide apart, the nearest first
// and farthest, and come back, or the glyphs are pushed outwards. `pool` is the light of the cells
// without their glyphs, smooth from one to the next.
const printShader = (print: string) => `${lightFragment}${glyphKit}
uniform sampler2D uState;
uniform vec2 uCells, uCell, uPrint;
uniform vec4 uWord, uOne, uTwo;
uniform float uTear, uLod, uRoom, uScale, uFlow;
float room(vec2 p) {
  vec2 out2 = max(uWord.xy - p, p - uWord.zw);
  return 1.0 - 0.92 * uRoom * smoothstep(0.1, -0.01, max(out2.x, out2.y));
}
vec2 torn(vec2 p) {
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float age = uWaves[i].z;
    float far = (length(d) - age * 0.75) / 0.13;
    if (uTear == 2.0) p -= normalize(d + 1e-5) * 0.11 * exp(-far * far - age * 1.3);
    far = d.y / (0.05 + 0.5 * age);
    if (uTear == 0.0) p.x += (rnd(ivec3((p.y - 0.5) / uCell.y + 0.5 * uCells.y, i, 5)) - 0.5) * 0.55 * exp(-far * far - age * 2.4) * smoothstep(0.0, 0.12, age);
  }
  return p;
}
struct Cell { vec4 s; vec2 q; };
Cell find(vec2 p) {
  vec2 g = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / uCell + 0.5 * uCells;
  ivec2 c = ivec2(floor(g));
  bool off = any(lessThan(g, vec2(0))) || any(greaterThanEqual(g, uCells));
  return Cell(off ? vec4(0) : texelFetch(uState, c, 0), (fract(g) - 0.5) * uPrint);
}
float inkOf(Cell c, vec2 shift) { return glyphAt(int(c.s.b * 255.0 + 0.5), c.q + shift, uLod); }
vec4 pool(vec2 p) { return texture(uState, ((p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / uCell + 0.5 * uCells) / uCells); }
${print}`;

// A wave runs along the word, the whole of it turns to face the pointer, and left alone it sways.
// A click's ring pushes its blocks outwards as it passes; where that or the pointer stirs them they
// change glyph. uMove: wave, tilt, where the wave is, sway. uTint: hue, scramble, solidity.
const wordVertex = `${lightKit}
in vec2 aPlace;
uniform vec4 uWord, uMove;
uniform vec3 uTint;
uniform float uSplit, uGlyphs, uReal;
uniform vec2 uGather;
out vec2 vQ;
out vec4 vOn;
flat out int vGlyph;
void main() {
  vec2 q = (vec2(gl_VertexID % 2, gl_VertexID / 2) - 0.5) * (1.0 + 2.0 * uSplit);
  float aspect = uResolution.x / uResolution.y;
  // Each block has its own place to drift in from, its own moment to set off, and its own glyph.
  float own = rnd(ivec3(gl_InstanceID, 1, 8));
  float from = rnd(ivec3(gl_InstanceID, 2, 8));
  float here = smoothstep(0.0, 1.0, uGather.x * 1.5 - own * 0.5);
  vec2 p = mix(vec2(from * aspect, own), aPlace, here);
  vec2 middle = 0.5 * (uWord.xy + uWord.zw);
  vec2 d = p - middle;
  float close = min(uPointer.z, 1.0);
  float hot = 0.0;
  vec2 push = vec2(0);
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 w = p - uWaves[i].xy;
    float far = (length(w) - uWaves[i].z * 0.8) / 0.09;
    float ring = exp(-far * far - uWaves[i].z * 0.7);
    push += normalize(w + 1e-4) * ring * 0.05;
    hot += ring;
  }
  vec2 h = p - uPointer.xy;
  float stir = max(hot, uPointer.z * exp(-dot(h, h) / (uReach * uReach * 0.35)) * uTint.y);
  float wave = sin(d.x * 7.0 - uMove.z * 2.2) * uMove.x * (0.5 + 0.8 * close);
  d.y += wave * 0.022 + 0.008 * sin(uTime) * uMove.w;
  vec2 lean = clamp(uPointer.xy - middle, -0.8, 0.8) * close * uMove.y + 0.16 * uMove.w * sin(uTime * vec2(0.7, 0.5));
  float z = 1.0 + (d.x * lean.x * 0.75 + d.y * lean.y * 1.6) * 0.8;
  d *= (1.0 - 0.18 * abs(lean)) / z;
  p = middle + d + push + lean * 0.03 + q * uGather.y / z;
  gl_Position = vec4(p.x / aspect * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  vQ = q;
  vOn = vec4(min(here * 1.4, 1.0), (aPlace.x - uWord.x) / (uWord.z - uWord.x), uTint.x * (close * (0.5 + 0.7 * sin(aPlace.x * 4.0 - uTime)) + 0.6 * hot), hot);
  if (stir > 0.35 * own + 0.1) from = rnd(ivec3(gl_InstanceID, uReal * 9.0 + own * 9.0, 8));
  vGlyph = int((0.35 + 0.65 * from) * (uGlyphs - 0.01));
}`;
// Each block's red and blue stand a little to either side: on a dark ground the three lights add up
// to the colour, and on a light one a pale red and a pale blue show past the ink. The glyph is
// brighter than its block, and the hue turns about the line from black to white.
const wordFragment = `${lightFragment}${glyphKit}
uniform vec3 uInk[3], uTint;
uniform float uLod, uSplit;
in vec2 vQ;
in vec4 vOn;
flat in int vGlyph;
float glyph;
float ink(vec2 d) {
  glyph = min(glyphAt(vGlyph, (vQ + d) * 1.15, uLod) * 1.3, 1.0);
  vec2 e = abs(vQ + d);
  return max(glyph, uTint.z * smoothstep(0.48, 0.43, max(e.x, e.y))) * vOn.x;
}
void main() {
  vec2 side = vec2(uSplit, uSplit * 0.3);
  float l = ink(side), r = ink(-side), a = ink(vec2(0));
  float t = vOn.y * 2.0;
  vec3 c = t < 1.0 ? mix(uInk[0], uInk[1], t) : mix(uInk[1], uInk[2], t - 1.0);
  c = clamp(c * cos(vOn.z) + cross(vec3(0.57735), c) * sin(vOn.z) + dot(c, vec3(0.33333)) * (1.0 - cos(vOn.z)), 0.0, 1.0);
  vec3 lit = mix(c, vec3(1), min((0.8 - 0.3 * uDark) * glyph * uTint.z + 0.5 * vOn.w, 1.0));
  if (uDark > 0.5) o = vec4(mix(c * 0.8, lit, glyph) * vec3(l, a, r), a);
  else o = vec4(lit * a, a) + max(l - a, 0.0) * vec4(0.6, 0.25, 0.25, 0.6) + max(r - a, 0.0) * vec4(0.25, 0.3, 0.6, 0.6);
}`;

/**
 * `lay` is light of a colour on a dark ground, or its ink on a light one, with a hot part that turns
 * white. A style that prints with it puts it before its main.
 */
export const layKit = `vec4 lay(vec3 hue, float light, float hot) {
  if (uDark > 0.5) return vec4(hue * light + vec3(1.0, 0.97, 0.92) * hot, light);
  light = min(light + hot * 0.5, 1.0);
  return vec4(hue * (1.0 - 0.25 * hot) * light, light);
}
`;

/** Where the word's blocks belong, in box heights. */
const spell = ({ settings: look, width, height, rtl }: Scene, family: string) => {
  const text = [...look.text].slice(0, 12).join("");
  const cells: number[] = [];
  let found = { cells, box: [0, 0, 0, 0], pitch: 0 };
  if (!text.trim()) return found;
  const font = `800 100px ${family}`;
  pictureOf(1, 1, 1, (measure) => {
    measure.font = font;
    const wide = measure.measureText(text).width / 100;
    // Over half the box wide, and never so tall that a short word fills it.
    const tall = Math.min(height * 0.5, (width * 0.62) / wide) * look.textSize;
    const fit = Math.min(tall, (width * 0.94) / wide);
    const pitch = Math.max(5, fit / 17);
    const [cols, rows] = [Math.ceil((fit * wide) / pitch), Math.ceil(fit / pitch)];
    const left = (width - cols * pitch) / 2;
    const middle = { top: 0.22, center: 0.5, bottom: 0.78 }[look.textPlace] * height;
    const top = middle - (rows * pitch) / 2;
    // It is drawn small, and its pixels are the glyphs.
    pictureOf(cols, rows, 1, (pen) => {
      pen.font = font.replace("100", String(fit / pitch));
      pen.textBaseline = "middle";
      pen.direction = rtl ? "rtl" : "ltr";
      pen.textAlign = "center";
      pen.fillText(text, cols / 2, rows / 2);
      const { data } = pen.getImageData(0, 0, cols, rows);
      for (let i = 0; i < cols * rows; i++) {
        if ((data[i * 4 + 3] ?? 0) < 110) continue;
        cells.push(
          (left + ((i % cols) + 0.5) * pitch) / height,
          (top + (Math.floor(i / cols) + 0.5) * pitch) / height,
        );
      }
    });
    found = {
      cells,
      box: [left, top, left + cols * pitch, top + rows * pitch].map((one) => one / height),
      pitch: pitch / height,
    };
  });
  return found;
};

/**
 * A painter for one style: `make` sets up its own drawing, or returns nothing where it can't run,
 * and `count` is how many of the five colours it uses. `rest` adds the colour of unlit letters.
 * The word and the glitch are the same in every style.
 */
export const glyphPainter = (
  canvas: HTMLCanvasElement,
  count: number,
  make: (gl: WebGL2RenderingContext) => GlyphStyle | undefined,
  { rest = false, floor = 0 } = {},
): BackgroundPainter<GlyphFieldLook> | undefined =>
  lightPainter<GlyphFieldLook>(
    canvas,
    (gl) => {
      const style = make(gl);
      const writer = shaderProgram(gl, wordFragment, wordVertex);
      if (!style || !writer) return undefined;
      const buffer = gl.createBuffer();
      let atlas: ReturnType<typeof makeAtlas> | undefined;
      let [stamped, spelled] = ["", ""];
      let word = { cells: [] as number[], box: [0, 0, 0, 0], pitch: 0 };

      return {
        // The style's own colours first, then the unlit letters', then the word's three.
        colors: (look) => {
          const { color, color2, color3, color4, color5, textColor, textColor2, textColor3 } = look;
          const own = [color, color2, color3, color4, color5].slice(0, count);
          const second = textColor2 === "transparent" ? textColor : textColor2;
          return [
            ...own.filter((one) => one !== "transparent"),
            ...(rest ? [look.restColor] : []),
            textColor,
            second,
            textColor3 === "transparent" ? second : textColor3,
          ].map(tokenColor);
        },
        prepare(scene) {
          const { settings: look, width, height, rtl } = scene;
          const family = getComputedStyle(canvas).fontFamily || "monospace";
          // Reading a drawing back is slow, so each is made again only when what it shows changes,
          // which includes its font arriving: a font may come in parts, each with its own letters.
          const here = document.fonts?.check(
            `600 9px ${family}`,
            look.glyphs + letters + look.text,
          );
          const sheet = [look.glyphs, family, here].join();
          if (sheet !== stamped) {
            gl.deleteTexture(atlas?.texture ?? null);
            atlas = makeAtlas(gl, look.glyphs, family);
          }
          const line = [sheet, look.text, look.textPlace, look.textSize, width, height, rtl].join();
          if (line === spelled) return;
          [stamped, spelled] = [sheet, line];
          word = spell(scene, family);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(word.cells), gl.STATIC_DRAW);
        },
        bands({ now, scene: { settings: look, still, height } }) {
          const often =
            look.effect === "glitch" ? 0.75 : look.style === "terminal" ? look.faults : 0;
          return slips(now.age, still ? 0 : often, look.faultShift, (look.size * 1.2) / height);
        },
        paint(frame) {
          const { now, scene, use } = frame;
          const { settings: look, height, ratio, still, palette } = scene;
          const at = still ? wordSeconds / 2 : now.age % wordSeconds;
          const gathered = word.cells.length
            ? smooth((at - 1) / 2.4) * smooth((12.4 - at) / 2.4)
            : 0;
          const shared: Values = {
            uAtlas: 2,
            uGlyphs: atlas?.count ?? 1,
            uWord: word.box,
            uRoom: gathered,
            uCount: palette.colors.length - (rest ? 4 : 3),
            uReal: now.age,
            uScale: look.scale,
            uFlow: look.flow,
            uTwinkle: look.twinkle,
          };
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, atlas?.texture ?? null);
          style.paint(frame, shared);
          if (gathered <= 0) return;

          gl.enable(gl.BLEND);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(0);
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.vertexAttribDivisor(0, 1);
          const split = look.textFringe * 0.005 * (1 + now.near);
          const size = word.pitch * 1.04;
          // Glyphs that overlap keep their colour rather than adding up to white.
          gl.blendEquation(palette.dark ? gl.MAX : gl.FUNC_ADD);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          use(writer, {
            ...shared,
            uInk: palette.colors
              .slice(-3)
              .flatMap((color) => color.map((channel) => channel / 255)),
            uMove: [
              look.textWave,
              look.textTilt,
              now.time * look.textWaveSpeed,
              look.textSway ? 1 : 0,
            ],
            uTint: [look.textHue * 1.6, look.pointerScramble, look.textBlocks],
            uSplit: split / size,
            uGather: [gathered, size],
            uLod: Math.max(0, Math.log2(tile / (size * height * ratio))),
          });
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, word.cells.length / 2);
          gl.blendEquation(gl.FUNC_ADD);
          gl.disableVertexAttribArray(0);
          gl.disable(gl.BLEND);
        },
        release() {
          gl.deleteTexture(atlas?.texture ?? null);
          gl.deleteBuffer(buffer);
          writer.release();
          style.release();
        },
      };
    },
    { rest: 24, writes: true, floor },
  );

/**
 * A style that is a grid of cells. `cell` is GLSL for `cell(c, p, heat)`: how bright a cell is, its
 * place along the colours and its glyph, light to heavy, each 0 to 1. `print` is the main that lays
 * the ink. `uniforms` gives the style's own numbers, which both may read.
 */
export const gridStyle =
  (
    cell: string,
    print: string,
    uniforms: (look: GlyphFieldLook) => {
      one?: number[];
      two?: number[];
      /** Seconds a cell goes on glowing, and how wide it is for its height. */
      linger?: number;
      wide?: number;
    },
  ) =>
  (gl: WebGL2RenderingContext): GlyphStyle | undefined => {
    const cells: ShaderProgram | undefined = shaderProgram(gl, cellShader(cell));
    const printer: ShaderProgram | undefined = shaderProgram(gl, printShader(print));
    if (!cells || !printer) return undefined;
    let grid: [Sheet, Sheet] | undefined;
    return {
      paint({ now, seconds, fresh, sheet, use, cover, scene }, shared) {
        const { settings: look, width, height, ratio } = scene;
        const { one = [0, 0, 0, 0], two = [0, 0, 0, 0], linger = 0, wide = 1 } = uniforms(look);
        const tall =
          (look.size * 1.2 * (look.style === "letters" ? look.spacing : 1)) / look.density;
        const [cols, rows] = [Math.ceil(width / (tall * wide)) + 2, Math.ceil(height / tall) + 2];
        let start = fresh;
        if (grid?.[0].width !== cols || grid[0].height !== rows) {
          for (const old of grid ?? []) old.release();
          grid = [makeSheet(gl, cols, rows), makeSheet(gl, cols, rows)];
          start = true;
        }
        const values = {
          ...shared,
          uCells: [cols, rows],
          uCell: [(tall * wide) / height, tall / height],
          uOne: one,
          uTwo: two,
          uTear: ["tear", "settle", "burst", "ring"].indexOf(look.clickStyle),
        };
        // Coming from nothing it runs up to now, so what lingers is there already.
        const steps = start && linger > 0 ? 10 : 1;
        for (let step = 1; step <= steps; step++) {
          const gap = steps > 1 ? 0.12 : seconds;
          bindSheets(gl, grid[0].texture);
          use(cells, {
            ...values,
            uTime: now.time - (steps - step) * gap * look.speed,
            uBefore: 0,
            uKeep: [
              start && step === 1 ? 0 : 1,
              Math.exp(-gap / 0.5),
              linger > 0 ? Math.exp(-gap / linger) : 0,
              look.pointerScramble,
            ],
          });
          cover(grid[1]);
          grid.reverse();
        }
        bindSheets(gl, grid[0].texture);
        // A glyph fills its cell, or less of it where the cells stand apart.
        const box = look.size * 1.3;
        use(printer, {
          ...values,
          uState: 0,
          uPrint: [(tall * wide) / box, tall / box],
          uLod: clamp(Math.log2(tile / (box * ratio)), 0, 5),
        });
        cover(sheet);
      },
      release() {
        for (const old of grid ?? []) old.release();
        cells.release();
        printer.release();
      },
    };
  };
