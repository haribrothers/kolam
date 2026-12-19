// What every style of the field shares: the sheet its glyphs are stamped from, the grid of cells
// that says which glyph shines where, the printing of that grid, and the word.
import {
  type BackgroundPainter,
  type BackgroundScene,
  clamp,
  pictureOf,
  type Rgb,
  type ShaderProgram,
  scatter,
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
  type Sheet,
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

const white: Rgb = [255, 255, 255];
/** Glyphs along each side of the sheet, and the pixels each has. */
const side = 8;
const tile = 64;
/** Seconds between one spelling of the word and the next, and between glitches at the least. */
const wordSeconds = 14;
const glitchSeconds = 0.8;

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&@#%?+*=<>/§¤";

/** Draws one glyph in the middle of a tile: a step from empty to full, or a character. */
const stamp = (pen: CanvasRenderingContext2D, set: string, glyph: string, share: number) => {
  if (set === "dots") {
    pen.beginPath();
    pen.arc(tile / 2, tile / 2, tile * (0.07 + 0.34 * share), 0, Math.PI * 2);
    pen.fill();
  } else if (set === "blocks") {
    // Small squares, four across and five down, more of them lit for each step.
    for (let i = 0; i < 20; i++)
      if (scatter(i, Math.round(share * 91)) < 0.06 + 0.94 * share ** 1.3)
        pen.fillRect(10 + (i % 4) * 11.5, 4 + Math.floor(i / 4) * 11.5, 9.5, 9.5);
  } else pen.fillText(glyph, tile / 2, tile / 2, tile * 0.64);
};

/** The sheet of glyphs, from the lightest to the heaviest, and how many it has. */
const makeAtlas = (gl: WebGL2RenderingContext, set: string, family: string) => {
  const drawn = set === "blocks" || set === "dots";
  const list = drawn
    ? Array.from({ length: 14 }, () => "")
    : [...new Set([...(set === "letters" ? letters : set)].filter((one) => one.trim()))].slice(
        0,
        side * side,
      );
  if (list.length === 0) list.push("·");
  const sheetOf = (glyphs: string[], done?: (pen: CanvasRenderingContext2D) => void) =>
    pictureOf(side * tile, side * tile, 1, (pen) => {
      pen.fillStyle = "white";
      pen.font = `600 ${tile * 0.72}px ${family}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      for (const [i, glyph] of glyphs.entries()) {
        pen.save();
        pen.translate((i % side) * tile, Math.floor(i / side) * tile);
        pen.beginPath();
        pen.rect(1, 1, tile - 2, tile - 2);
        pen.clip();
        stamp(pen, set, glyph, i / Math.max(1, glyphs.length - 1));
        pen.restore();
      }
      done?.(pen);
    });
  let order = list;
  if (!drawn)
    sheetOf(list, (pen) => {
      const { data } = pen.getImageData(0, 0, side * tile, side * tile);
      const weigh = (i: number) => {
        let sum = 0;
        const from = (Math.floor(i / side) * side * tile + (i % side)) * tile;
        for (let y = 0; y < tile; y += 3)
          for (let x = 0; x < tile; x += 3) sum += data[(from + y * side * tile + x) * 4 + 3] ?? 0;
        return sum;
      };
      const weights = new Map(list.map((glyph, i) => [glyph, weigh(i)]));
      order = [...list].sort((a, b) => (weights.get(a) ?? 0) - (weights.get(b) ?? 0));
    });
  const texture = shaderPicture(gl, 0, sheetOf(order));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return { texture, count: order.length };
};

/** `glyphAt(index, q, lod)` is how much of a glyph covers a place in its tile, from -0.5 to 0.5. */
export const glyphKit = `uniform sampler2D uAtlas;
uniform float uGlyphs;
float glyphAt(int i, vec2 q, float lod) {
  if (max(abs(q.x), abs(q.y)) > 0.49) return 0.0;
  return textureLod(uAtlas, (vec2(i % ${side}, i / ${side}) + q + 0.5) / ${side}.0, lod).a;
}
`;
/** `soft(p, n)` is smooth noise, one kind for each `n`, and `cloud` two of them laid together. */
export const noiseKit = `float soft(vec2 p, int n) {
  vec2 c = floor(p);
  vec2 f = p - c;
  f = f * f * (3.0 - 2.0 * f);
  ivec3 i = ivec3(c, n + int(uSeed) * 7);
  return mix(mix(rnd(i), rnd(i + ivec3(1, 0, 0)), f.x), mix(rnd(i + ivec3(0, 1, 0)), rnd(i + ivec3(1, 1, 0)), f.x), f.y);
}
float cloud(vec2 p, int n) { return 0.65 * soft(p, n) + 0.35 * soft(p * 2.1 + 9.0, n + 1); }
`;

// Works out every cell once a frame, on a sheet with a pixel for each: how bright it is, its place
// along the colours, its glyph and how much the pointer has stirred it. It reads the frame before,
// so light can linger and what is stirred can settle. A stirred glyph turns into another several
// times a second.
const cellShader = (cell: string) => `${lightFragment}${noiseKit}
uniform sampler2D uBefore;
uniform vec2 uCells, uCell;
uniform vec4 uKeep, uOne, uTwo;
uniform float uReal, uGlyphs, uScale, uFlow, uTwinkle;
${cell}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(c) + 0.5 - 0.5 * uCells) * uCell + vec2(0.5 * uResolution.x / uResolution.y, 0.5);
  vec4 old = texelFetch(uBefore, c, 0) * uKeep.x;
  vec2 d = p - uPointer.xy;
  float heat = uPointer.z * exp(-dot(d, d) / (uReach * uReach * 0.6));
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    float far = (distance(p, uWaves[i].xy) - uWaves[i].z * 0.7) / 0.07;
    heat = max(heat, 1.3 * exp(-far * far - uWaves[i].z * 1.1));
  }
  heat = clamp(max(heat, old.a * uKeep.y - 0.004), 0.0, 1.0);
  vec4 s = cell(c, p, heat);
  if (heat * uKeep.w > rnd(ivec3(c, 3)) * 0.9 + 0.08) s.z = rnd(ivec3(c, int(uReal * 9.0 + rnd(ivec3(c, 4)) * 9.0)));
  o = vec4(clamp(max(s.x, old.r * uKeep.z - 0.004), 0.0, 1.0), clamp(s.y, 0.0, 1.0), floor(clamp(s.z, 0.0, 0.999) * uGlyphs) / 255.0, heat);
}`;

// Prints the grid: each pixel finds its cell, and lays that cell's glyph in its light. `room` clears
// the field around the word. `torn` is what a click does: whole rows slide apart, the nearest first
// and farthest, and come back, or the glyphs are pushed outwards. `pool` is the light of the cells
// without their glyphs, smooth from one to the next. `lay` is light of a colour on a dark ground, or
// its ink on a light one, with a hot part that turns white.
const printShader = (print: string) => `${lightFragment}${glyphKit}
uniform sampler2D uState;
uniform vec2 uCells, uCell;
uniform vec4 uWord, uTear, uPrint, uOne, uTwo;
uniform float uLod, uRoom;
float room(vec2 p) {
  vec2 out2 = max(uWord.xy - p, p - uWord.zw);
  return 1.0 - 0.92 * uRoom * smoothstep(0.1, -0.01, max(out2.x, out2.y));
}
vec2 torn(vec2 p) {
  for (int i = 0; i < 3; i++) if (uWaves[i].z > 0.0) {
    vec2 d = p - uWaves[i].xy;
    float age = uWaves[i].z;
    if (uTear.x == 0.0) {
      float row = floor((p.y - 0.5) / uCell.y);
      float far = abs(d.y) / (0.05 + 0.5 * age);
      p.x += (rnd(ivec3(int(row), i, 5)) - 0.5) * 0.55 * exp(-far * far - age * 2.4) * smoothstep(0.0, 0.12, age);
    } else if (uTear.x == 2.0) {
      float far = (length(d) - age * 0.75) / 0.13;
      p -= normalize(d + 1e-5) * 0.11 * exp(-far * far - age * 1.3);
    }
  }
  return p;
}
struct Cell { vec4 s; vec2 q; };
Cell find(vec2 p) {
  vec2 g = (p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / uCell + 0.5 * uCells;
  ivec2 c = ivec2(floor(g));
  bool off = any(lessThan(g, vec2(0))) || any(greaterThanEqual(g, uCells));
  return Cell(off ? vec4(0) : texelFetch(uState, c, 0), (fract(g) - 0.5) * uPrint.xy);
}
float inkOf(Cell c, vec2 shift) { return glyphAt(int(c.s.b * 255.0 + 0.5), c.q + shift, uLod); }
vec4 pool(vec2 p) { return texture(uState, ((p - vec2(0.5 * uResolution.x / uResolution.y, 0.5)) / uCell + 0.5 * uCells) / uCells); }
vec4 lay(vec3 hue, float light, float hot) {
  if (uDark > 0.5) return vec4(hue * light + vec3(1.0, 0.97, 0.92) * hot, light);
  light = min(light + hot * 0.5, 1.0);
  return vec4(hue * (1.0 - 0.25 * hot) * light, light);
}
${print}`;

// A wave runs along the word, and the whole of it turns to face the pointer.
const wordVertex = `${lightKit}
in vec4 aPlace;
in vec2 aGlyph;
uniform vec4 uWord, uMove;
uniform float uSplit;
uniform vec2 uGather;
out vec2 vQ;
out float vOn;
flat out int vGlyph;
void main() {
  vec2 q = (vec2(gl_VertexID % 2, gl_VertexID / 2) - 0.5) * (1.0 + 2.0 * uSplit);
  float aspect = uResolution.x / uResolution.y;
  float here = smoothstep(0.0, 1.0, uGather.x * 1.5 - aGlyph.y * 0.5);
  vec2 p = mix(aPlace.zw, aPlace.xy, here);
  vec2 middle = 0.5 * (uWord.xy + uWord.zw);
  vec2 d = p - middle;
  float wave = sin(d.x * 7.0 - uMove.w * 2.2) * uMove.x;
  d.y += wave * 0.022;
  vec2 lean = clamp(uPointer.xy - middle, -0.8, 0.8) * min(uPointer.z, 1.0) * uMove.y;
  float z = 1.0 + (d.x * lean.x * 0.75 + d.y * lean.y * 1.6) * 0.8 + wave * 0.05;
  d *= vec2(1.0 - 0.18 * abs(lean.x), 1.0 - 0.18 * abs(lean.y)) / z;
  p = middle + d + lean * 0.03 + q * uGather.y / z;
  gl_Position = vec4(p.x / aspect * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  vQ = q;
  vOn = min(here * 1.4, 1.0);
  vGlyph = int(aGlyph.x);
}`;
// Each glyph's red and blue stand a little to either side: on a dark ground the three lights add up
// to the colour, and on a light one a pale red and a pale blue show past the ink. Full glyphs shine
// less, as they lie close enough to turn the word white.
const wordFragment = `${lightFragment}${glyphKit}
uniform vec3 uInk;
uniform float uLod, uSplit;
in vec2 vQ;
in float vOn;
flat in int vGlyph;
float ink(vec2 d) { return min(glyphAt(vGlyph, vQ + d, uLod) * 1.6, 1.0) * vOn; }
void main() {
  vec2 side = vec2(uSplit, uSplit * 0.3);
  float a = ink(vec2(0));
  float l = uSplit > 0.0 ? ink(side) : a;
  float r = uSplit > 0.0 ? ink(-side) : a;
  if (uDark > 0.5) o = vec4(uInk * vec3(l, a, r) * mix(1.15, 0.5, smoothstep(0.1, 0.6, glyphAt(vGlyph, vec2(0), 6.0))), a);
  else {
    vec4 pale = max(l - a, 0.0) * vec4(1.0, 0.45, 0.4, 1) + max(r - a, 0.0) * vec4(0.4, 0.55, 1.0, 1);
    o = vec4(uInk * a, a) + pale * 0.6;
  }
}`;

/** Where the word's glyphs belong and where each drifts in from, in box heights. */
const spell = ({ settings: look, width, height, rtl }: Scene, family: string, count: number) => {
  const text = [...look.text].slice(0, 12).join("");
  const cells: number[] = [];
  let found = { cells, box: [0, 0, 0, 0], pitch: 0 };
  if (!text.trim()) return found;
  const font = `700 100px ${family}`;
  pictureOf(1, 1, 1, (measure) => {
    measure.font = font;
    const wide = measure.measureText(text).width / 100;
    const tall = Math.min(height * 0.34, (width * 0.86) / wide);
    const pitch = Math.max(4, tall / 26);
    const [cols, rows] = [Math.ceil((tall * wide) / pitch), Math.ceil((tall * 1.15) / pitch)];
    const left = (width - cols * pitch) / 2;
    const middle = { top: 0.2, center: 0.5, bottom: 0.8 }[look.textPlace] * height;
    const top = middle - (rows * pitch) / 2;
    // It is drawn small, and its pixels are the glyphs.
    pictureOf(cols, rows, 1, (pen) => {
      pen.font = font.replace("100", String(tall / pitch));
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
          (scatter(i, 1) * width) / height,
          scatter(i, 2),
          Math.floor((0.7 + 0.3 * scatter(i, 3)) * (count - 0.01)),
          scatter(i, 4),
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
 * and `count` is how many of the five colours it uses.
 * The word and the glitch are the same in every style.
 */
export const glyphPainter = (
  canvas: HTMLCanvasElement,
  count: number,
  make: (gl: WebGL2RenderingContext) => GlyphStyle | undefined,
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
        // The style's own colours first, then the word's.
        colors: ({ color, color2, color3, color4, color5, textColor }) =>
          [...[color, color2, color3, color4, color5].slice(0, count), textColor].map(tokenColor),
        prepare(scene) {
          const { settings: look, width, height, rtl } = scene;
          const family = getComputedStyle(canvas).fontFamily || "monospace";
          // Reading a drawing back is slow, so each is made again only when what it shows changes,
          // which includes its font arriving.
          const sheet = [look.glyphs, family, document.fonts?.check(`9px ${family}`)].join();
          if (sheet !== stamped) {
            gl.deleteTexture(atlas?.texture ?? null);
            atlas = makeAtlas(gl, look.glyphs, family);
          }
          const line = [sheet, look.text, look.textPlace, width, height, rtl].join();
          if (line === spelled) return;
          [stamped, spelled] = [sheet, line];
          word = spell(scene, family, atlas?.count ?? 1);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(word.cells), gl.STATIC_DRAW);
        },
        // A glitch shifts a band or two for part of its turn, and not on every turn.
        bands({ now, scene: { settings: look, still, height } }) {
          const turn = Math.floor(now.age / glitchSeconds);
          const on =
            look.effect === "glitch" &&
            !still &&
            now.age % glitchSeconds < 0.22 &&
            scatter(turn, 11) < 0.75;
          return [12, 14].flatMap((salt) => {
            const foot = scatter(turn, salt);
            const tall = ((2 + scatter(turn, salt + 1) * 4) * look.size * 1.3) / height;
            return [foot, foot + tall, on ? (scatter(turn, salt + 3) - 0.5) * 0.16 : 0];
          });
        },
        paint(frame) {
          const { now, scene, use, eased } = frame;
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
            uCount: palette.colors.length - 1,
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
          for (const [slot, size, from] of [
            [0, 4, 0],
            [1, 2, 16],
          ] as const) {
            gl.enableVertexAttribArray(slot);
            gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 24, from);
            gl.vertexAttribDivisor(slot, 1);
          }
          const color = (palette.colors.at(-1) ?? white).map((channel) => channel / 255);
          const split = look.textFringe * 0.007 * (1 + Math.hypot(now.near * look.textTilt));
          const size = word.pitch * 2;
          // Glyphs that overlap keep their colour rather than adding up to white.
          gl.blendEquation(palette.dark ? gl.MAX : gl.FUNC_ADD);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          use(writer, {
            ...shared,
            uInk: color,
            uMove: [look.textWave, look.textTilt, eased, now.time],
            uSplit: split / size,
            uGather: [gathered, size],
            uLod: Math.max(0, Math.log2(tile / Math.max(1, size * height * ratio))),
          });
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, word.cells.length / 6);
          gl.blendEquation(gl.FUNC_ADD);
          for (const slot of [0, 1]) gl.disableVertexAttribArray(slot);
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
    { rest: 24, writes: true },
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
      tear?: boolean;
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
        const {
          one = [0, 0, 0, 0],
          two = [0, 0, 0, 0],
          linger = 0,
          wide = 1,
          tear,
        } = uniforms(look);
        const tall = (look.size * 1.2) / look.density;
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
          uPrint: [(tall * wide) / box, tall / box, 0, 0],
          uTear: [
            tear === false ? 1 : ["tear", "settle", "burst"].indexOf(look.clickStyle),
            0,
            0,
            0,
          ],
          uLod: clamp(Math.log2(tile / Math.max(1, box * ratio)), 0, 5),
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
