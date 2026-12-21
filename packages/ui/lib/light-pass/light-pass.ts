"use client";

// Finishes a background that draws itself on the graphics card in steps of its own. The background
// draws its lines or letters on a sheet; this blurs what is bright on it into a halo, puts the two
// together, and adds brightness, grain, the fade at the edges, the entrance and the quiet zone. It
// also follows the pointer and the clicks, and finds how many pixels the card can keep up with.
import {
  type BackgroundPainter,
  type BackgroundScene,
  type CreatePainter,
  cardDone,
  clamp,
  pixelRatio,
  type ShaderProgram,
  scatter,
  shaderKit,
  shaderProgram,
  shaderSurface,
  shaderUniforms,
} from "../background/background";

type Values = Record<string, number | readonly number[]>;

/** The settings every such background has. One without a control of its own for some leaves them out. */
export interface LightLook {
  /** Medium where the background has no such setting. */
  quality?: "low" | "medium" | "high";
  brightness?: number;
  glow?: number;
  speed: number;
  grain?: number;
  edgeFade?: number;
  opacity: number;
  seed?: number;
  followPointer: boolean;
  pointerPull: number;
  pointerSize?: number;
  /** Seconds it takes to catch up with the pointer, 0.09 unless it says. */
  catchUp?: number;
  clickEffect: boolean;
  entrance: boolean;
}

/** A picture drawn off screen, to be read by the next step. */
export interface Sheet {
  texture: WebGLTexture;
  buffer: WebGLFramebuffer;
  width: number;
  height: number;
  /** Puts what was drawn on the texture: a sheet with depth is drawn smooth-edged beside it first. */
  settle(): void;
  release(): void;
}

/** Where everything is at one moment. Places are in box heights from the top left corner. */
export interface LightMoment {
  time: number;
  age: number;
  x: number;
  y: number;
  near: number;
  /** A press is held, for a background that answers one. */
  held: boolean;
  waves: { x: number; y: number; age: number }[];
  trail: { x: number; y: number; heat: number }[];
}

/** What a background is given to draw one frame of itself. */
export interface LightFrame<S> {
  gl: WebGL2RenderingContext;
  scene: BackgroundScene<S>;
  now: LightMoment;
  /** Seconds since the frame before, and whether it follows on from nothing. */
  seconds: number;
  fresh: boolean;
  /** How many steps the quality has come down for a slow graphics card. */
  eased: number;
  /** What to draw on: clear, without blending or depth. */
  sheet: Sheet;
  /** Makes a program the one that draws, with the uniforms of `lightKit` and the ones given. */
  use(program: ShaderProgram, values: Values): void;
  /** Draws over a whole sheet. */
  cover(into: Sheet): void;
}

export const waveCount = 3;
export const trailCount = 8;

/**
 * The start of a shader that draws on the sheet. `at()` is the pixel in box heights from the top
 * left corner; `ramp(t)` runs from the first colour to the last; `uPointer` is where the pointer is
 * and how much it is there; `uWaves` holds each click's place and its age, 0 for none. A light
 * drawn on a dark ground adds up; on a light one it is ink with its opacity.
 */
export const lightKit = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform float uPx, uTime, uDark, uCount, uSeed, uReach;
uniform vec3 uColors[6], uPointer, uWaves[${waveCount}], uTrail[${trailCount}];
const float TAU = 6.2831853;
float rnd(ivec3 p) {
  uvec3 u = uvec3(p) * uvec3(1597334677u, 3812015801u, 2798796415u);
  uint n = (u.x ^ u.y ^ u.z) * 1597334677u;
  return float((n ^ (n >> 15u)) & 0xffffffu) / 16777215.0;
}
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * (uCount - 1.0);
  int i = int(min(t, max(uCount - 2.0, 0.0)));
  return mix(uColors[i], uColors[min(i + 1, 5)], t - float(i));
}
`;
export const lightFragment = `${lightKit}out vec4 o;
vec2 at() { return vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uResolution.y; }
`;

/** `soft(p, n)` is smooth noise from 0 to 1, another for each `n` and each seed. */
export const noiseKit = `float soft(vec2 p, int n) {
  vec2 c = floor(p);
  vec2 f = p - c;
  f = f * f * (3.0 - 2.0 * f);
  ivec3 i = ivec3(c, n + int(uSeed) * 7);
  return mix(mix(rnd(i), rnd(i + ivec3(1, 0, 0)), f.x), mix(rnd(i + ivec3(0, 1, 0)), rnd(i + ivec3(1, 1, 0)), f.x), f.y);
}
`;

/**
 * For a part that softens its own drawing behind the quiet zone, before the pass checks the text's
 * contrast: `hush(p)` is how far a point, in CSS pixels from the top left, lies in the zone, 0 to
 * 1. It reaches as far as the pass's rounder zone does, so what the pass would still have to
 * darken there is already faint, and eases out over twice the zone's feather, so
 * its edge never shows as a shape. Set its uniforms with `hushValues`.
 */
export const hushKit = `uniform vec4 uHush[4];
uniform vec2 uHushOf;
float hush(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < 4; i++) if (float(i) < uHushOf.x) {
    vec4 r = uHush[i];
    vec2 e = max(abs(p - 0.5 * (r.xy + r.zw)) - 0.6 * (r.zw - r.xy), 0.0);
    h = max(h, 1.0 - smoothstep(0.0, 2.0 * uHushOf.y, length(e)));
  }
  return h;
}
`;

/** The uniforms `hushKit` reads, from the scene's quiet zone. */
export const hushValues = ({ quiet }: BackgroundScene<unknown>): Record<string, number[]> => ({
  uHush: [0, 1, 2, 3].flatMap((i) => {
    const rect = quiet.rects[i];
    return rect ? [rect.left, rect.top, rect.right, rect.bottom] : [0, 0, 0, 0];
  }),
  uHushOf: [
    quiet.props.quietZone === "off" ? 0 : Math.min(4, quiet.rects.length),
    Math.max(1, quiet.props.quietFeather),
  ],
});

/**
 * Two bands that slip sideways for a moment, for a painter's `bands`. `often` is the share of turns
 * that have one and `far` how far it goes, each 0 to 1; `tall` is the height of a row as a share of
 * the box. A turn lasts 0.8 s, so it never comes more than 3 times a second.
 */
export const slips = (age: number, often: number, far: number, tall: number): number[] => {
  const turn = Math.floor(age / 0.8);
  const on = age % 0.8 < 0.22 && scatter(turn, 11) < often;
  return [12, 14].flatMap((salt) => {
    const foot = scatter(turn, salt);
    const top = foot + (2 + scatter(turn, salt + 1) * 4) * tall;
    return [foot, top, on ? (scatter(turn, salt + 3) - 0.5) * 0.5 * far : 0];
  });
};

// Shrinks the sheet, then blurs it one way and the other.
const blurShader = `#version 300 es
precision highp float;
uniform sampler2D uSheet;
uniform vec2 uStep, uSize;
uniform int uBlur;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  o = vec4(0);
  if (uBlur == 0) for (int i = 0; i < 4; i++) o += 0.25 * texture(uSheet, uv + uStep * vec2(i % 2 * 2 - 1, i / 2 * 2 - 1));
  else {
    o = 0.227 * texture(uSheet, uv);
    for (float i = 0.0; i < 2.0; i++) {
      vec2 d = uStep * (1.385 + 1.846 * i);
      o += (i < 1.0 ? 0.316 : 0.0703) * (texture(uSheet, uv + d) + texture(uSheet, uv - d));
    }
  }
}`;

const finishShader = `${shaderKit}
uniform sampler2D uSheet, uHalo;
uniform vec4 uFinish;
uniform vec2 uLit;
uniform vec3 uBands[2];
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 rim = min(uv, 1.0 - uv) * vec2(uResolution.x / uResolution.y, 1.0);
  for (int i = 0; i < 2; i++) if (uv.y > uBands[i].x && uv.y < uBands[i].y) uv.x += uBands[i].z;
  vec4 s = texture(uSheet, uv);
  vec4 halo = 0.5 * textureLod(uHalo, uv, 0.0) + 0.45 * textureLod(uHalo, uv, 2.0) + 0.4 * textureLod(uHalo, uv, 4.0);
  float g = 1.0 + (hash(floor(gl_FragCoord.xy / max(1.0, uPx)) + 0.37) - 0.5) * uFinish.y * 0.9;
  float a;
  vec3 c;
  if (uDark > 0.5) {
    c = (s.rgb + halo.rgb * uLit.x * 1.5) * uFinish.x * g;
    a = max(c.r, max(c.g, c.b));
    c += max(a - 1.0, 0.0) * 0.35;
    a = min(max(a, max(c.r, max(c.g, c.b))), 1.0);
    c = min(c, 1.0) / max(a, 1e-4);
  } else {
    vec4 ink = s + halo * uLit.x * 0.8 * (1.0 - s.a);
    c = ink.rgb / max(ink.a, 1e-4);
    a = 1.0 - pow(1.0 - min(ink.a * g, 1.0), uFinish.x);
  }
  a *= mix(1.0, smoothstep(0.0, 0.5 * uFinish.z + 1e-4, min(rim.x, rim.y)), step(0.001, uFinish.z));
  show(c, a * uFinish.w * uLit.y);
}`;

/**
 * Makes a sheet of 8-bit colour. With `depth`, things hide one another on it, and their edges are
 * smooth: each pixel there is the mean of four places in it.
 */
export const makeSheet = (
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  { depth = false, mips = false } = {},
): Sheet => {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, mips ? 5 : 1, gl.RGBA8, width, height);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  const flat = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, flat);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const buffer = depth ? gl.createFramebuffer() : flat;
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  const layers = (
    depth
      ? [
          [gl.COLOR_ATTACHMENT0, gl.RGBA8],
          [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24],
        ]
      : []
  ).map(([place = 0, format = 0]) => {
    const layer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, layer);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, width, height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, layer);
    return layer;
  });
  return {
    texture,
    buffer,
    width,
    height,
    settle() {
      if (!depth) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, buffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat);
      const all = [0, 0, width, height] as const;
      gl.blitFramebuffer(...all, ...all, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    },
    release() {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(flat);
      gl.deleteFramebuffer(buffer);
      for (const layer of layers) gl.deleteRenderbuffer(layer);
    },
  };
};

/** Puts textures in the units a shader reads them from, the first in unit 0. */
export const bindSheets = (
  gl: WebGL2RenderingContext,
  ...textures: (WebGLTexture | undefined)[]
): void => {
  for (const [unit, texture] of textures.entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture ?? null);
  }
};

/** The share of the canvas's pixels each quality draws. */
const qualityShare = (quality: LightLook["quality"]) =>
  quality === "low" ? 0.5 : quality === "high" ? 1 : Math.max(0.75, 1 / Math.max(1, pixelRatio()));
/** The shares of that a slow graphics card comes down to, one after another. */
const eases = [1, 0.75, 0.58, 0.45, 0.35];
/** The most ms a frame may take before it comes down, leaving the page room in a 20 ms frame. */
const pace = 11;
/** A box this small, in square px, costs any card too little to come down for. */
const small = 40_000;

/**
 * A painter that draws with `paint` and finishes it with light. `rest` is the moment its still
 * frame holds, `trail` how many seconds the pointer's trail lasts and `wave` how long a click does.
 * `depth` gives the sheet a depth of its own. `floor` is the least share of the canvas's pixels it
 * may draw, for a background whose marks must stay crisp, and `most` the share of each quality's
 * pixels it draws, for a soft one that loses nothing at fewer. Nothing without WebGL2.
 */
export const lightPainter = <S extends LightLook>(
  canvas: HTMLCanvasElement,
  setUp: (gl: WebGL2RenderingContext) =>
    | {
        colors(settings: S): string[];
        paint(frame: LightFrame<S>): void;
        /** Bands that stand aside, as their foot, top and shift, each a share of the box. */
        bands?(frame: LightFrame<S>): readonly number[];
        prepare?(scene: BackgroundScene<S>): void;
        release(): void;
      }
    | undefined,
  {
    rest = 20,
    trail = 1.4,
    wave = 3,
    gap = 0.35,
    depth = false,
    writes = false,
    floor = 0,
    most = 1,
    holds,
    own = [],
  }: {
    rest?: number;
    trail?: number;
    wave?: number;
    /** Seconds before another click counts. */
    gap?: number;
    depth?: boolean;
    writes?: boolean;
    floor?: number;
    most?: number;
    /** Whether a press can be held. */
    holds?: (settings: S) => boolean;
    /** What its own shader draws, or leaves out, instead of the finish. */
    own?: readonly ("grain" | "glow")[];
  } = {},
): BackgroundPainter<S> | undefined => {
  const surface = shaderSurface(canvas, finishShader);
  const gl = canvas.getContext("webgl2");
  const blur = gl && shaderProgram(gl, blurShader);
  const part = blur && setUp(gl);
  if (!surface || !part) return undefined;

  const share = (quality: LightLook["quality"], step: number) =>
    Math.max(floor, qualityShare(quality) * (eases[step] ?? 1)) * most;
  const start = (): LightMoment => ({
    time: rest,
    age: 0,
    x: 0.5,
    y: 0.5,
    near: 0,
    held: false,
    waves: [],
    trail: [],
  });
  let now = start();
  let eased = 0;
  let late = 0;
  let passed = 0;
  let fresh = true;
  let sheet: Sheet | undefined;
  let halo: Sheet | undefined;
  let spare: Sheet | undefined;

  const resize = (width: number, height: number) => {
    if (sheet?.width === width && sheet.height === height) return;
    for (const one of [sheet, halo, spare]) one?.release();
    const [w, h] = [Math.max(16, Math.ceil(width / 4)), Math.max(16, Math.ceil(height / 4))];
    sheet = makeSheet(gl, width, height, { depth });
    halo = makeSheet(gl, w, h, { mips: true });
    spare = makeSheet(gl, w, h);
  };
  const cover = (into: Sheet) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.buffer);
    gl.viewport(0, 0, into.width, into.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const render = (scene: BackgroundScene<S>, moment: LightMoment) => {
    if (gl.isContextLost()) return;
    const { settings: look, palette, width, height, ratio, still } = scene;
    resize(Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio)));
    if (!sheet || !halo || !spare) return;
    const colors = palette.colors.map((color) => color.map((channel) => channel / 255));
    const uniforms = shaderUniforms(scene);
    const list = <T>(rows: T[], length: number, to: (row: T) => number[]) =>
      Array.from({ length }, (_, i) => (rows[i] ? to(rows[i]) : [0, 0, 0])).flat();
    const shared: Values = {
      uResolution: [sheet.width, sheet.height],
      uPx: ratio,
      uTime: moment.time,
      uDark: palette.dark ? 1 : 0,
      uSeed: look.seed ?? 108,
      uReach: 0.2 * (look.pointerSize ?? 1),
      uCount: Math.max(1, colors.length),
      uColors: Array.from(
        { length: 6 },
        (_, i) => colors[Math.min(i, colors.length - 1)] ?? [0, 0, 0],
      ).flat(),
      uPointer: [moment.x, moment.y, moment.near * look.pointerPull],
      uWaves: list(moment.waves, waveCount, ({ x, y, age }) => [x, y, Math.max(age, 1e-3)]),
      uTrail: list(moment.trail, trailCount, ({ x, y, heat }) => [x, y, heat * look.pointerPull]),
    };
    const frame: LightFrame<S> = {
      gl,
      scene,
      now: moment,
      seconds: passed,
      fresh,
      eased,
      sheet,
      use: (program, values) => program.set({ ...shared, ...values }),
      cover,
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.buffer);
    gl.viewport(0, 0, sheet.width, sheet.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    part.paint(frame);
    sheet.settle();
    [fresh, passed] = [false, 0];
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    for (const [from, into, step, kind] of [
      [sheet, halo, [1 / sheet.width, 1 / sheet.height], 0],
      [halo, spare, [1 / halo.width, 0], 1],
      [spare, halo, [0, 1 / halo.height], 1],
    ] as const) {
      bindSheets(gl, from.texture);
      blur.set({ uSheet: 0, uStep: step, uSize: [into.width, into.height], uBlur: kind });
      cover(into);
    }
    bindSheets(gl, sheet.texture, halo.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    surface.set({
      ...uniforms,
      uDark: shared.uDark ?? 0,
      uSheet: 0,
      uHalo: 1,
      uBands: part.bands?.(frame) ?? [0, 0, 0, 0, 0, 0],
      uFinish: [
        look.brightness ?? 1,
        own.includes("grain") ? 0 : (look.grain ?? 0),
        look.edgeFade ?? 0,
        look.opacity,
      ],
      uLit: [
        own.includes("glow") ? 0 : (look.glow ?? 0),
        still || !look.entrance ? 1 : clamp(moment.age / 0.8, 0, 1) ** 0.7,
      ],
    });
    surface.draw();
  };

  const strike = (x: number, y: number) => {
    // Quick clicks never pile up into a flash.
    const last = now.waves.at(-1);
    if (last && last.age < gap) return;
    now.waves = [...now.waves, { x, y, age: 0 }].slice(-waveCount);
  };

  return {
    ownQuiet: true,
    writes,
    detail: ({ quality }) => share(quality, eased),
    colors: part.colors,
    prepare: (scene) => part.prepare?.(scene),
    async ready(settings) {
      if (!settings) return;
      // Draws it at the size it will have, from the smallest up, and stops before a frame takes
      // too long, so it starts at a size this card can keep. The canvas is out of the page for now.
      const { clientWidth = 1, clientHeight = 1 } = canvas.parentElement ?? {};
      const colors = part.colors(settings).map((): [number, number, number] => [128, 128, 128]);
      const first = clientWidth * clientHeight < small ? 0 : eases.length - 1;
      const draw = (step: number, dark = true) => {
        eased = step;
        const ratio = pixelRatio() * share(settings.quality, step);
        const scene: BackgroundScene<S> = {
          settings,
          palette: { ground: [0, 0, 0], text: [0, 0, 0], muted: [0, 0, 0], dark, colors },
          width: Math.max(1, clientWidth),
          height: Math.max(1, clientHeight),
          ratio,
          rtl: false,
          still: false,
          coarse: false,
          pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
          quiet: {
            props: { quietZone: "off", quietPadding: 0, quietFeather: 0, quietShape: "box" },
            rects: [],
          },
        };
        canvas.width = Math.round(scene.width * ratio);
        canvas.height = Math.round(scene.height * ratio);
        if (step === first) part.prepare?.(scene);
        // Past its entrance, when everything it ever draws is there: a shader used for the first
        // time later on would hold up the page.
        render(scene, { ...start(), age: rest });
        return cardDone(gl);
      };
      let step = first;
      await draw(step);
      // A busy page can make a frame late on a good card, so a size gets three tries, or two when it
      // is nowhere near.
      const keeps = async (next: number) => {
        for (let tries = 0; tries < 3; tries++) {
          const took = await draw(next);
          if (took <= pace) return true;
          if (tries > 0 && took > pace * 4) return false;
        }
        return false;
      };
      while (step > 0 && (await keeps(step - 1))) step--;
      // On a light page colour is laid on in another way than on a dark one. Without a graphics card
      // the browser gets each way ready the first time it is used, which holds up the page for a
      // moment, so both are drawn here, while the canvas is still out of the page.
      await draw(step, false);
      eased = step;
      fresh = true;
    },
    advance(seconds, { settings: look, pointer, width, height }) {
      late = seconds > 0.034 && width * height >= small ? late + 1 : Math.max(0, late - 0.5);
      if (late > 12 && eased < eases.length - 1) [eased, late] = [eased + 1, 0];
      now.time += seconds * look.speed;
      now.age += seconds;
      passed += seconds;
      const here = look.followPointer && pointer.inside;
      if (here) {
        const [x, y] = [pointer.x / height, pointer.y / height];
        // It comes in where the pointer is rather than flying there from where it left.
        const follow =
          now.near < 0.02 ? 1 : 1 - Math.exp(-seconds / Math.max(0.01, look.catchUp ?? 0.09));
        now.x += (x - now.x) * follow;
        now.y += (y - now.y) * follow;
        const last = now.trail.at(-1);
        if (!last || Math.hypot(now.x - last.x, now.y - last.y) > 0.09 * (look.pointerSize ?? 1))
          now.trail = [...now.trail, { x: now.x, y: now.y, heat: 1 }].slice(-trailCount);
      }
      now.near += ((here ? 1 : 0) - now.near) * (1 - Math.exp(-seconds * 6));
      const cool = Math.exp(-seconds / trail);
      now.trail = now.trail
        .map((one) => ({ ...one, heat: one.heat * cool }))
        .filter(({ heat }) => heat > 0.02);
      // With every ring in use, the oldest hurries through its fade within one gap, so the soonest
      // next click finds it already gone instead of cutting off a bright ring.
      const full = now.waves.length >= waveCount;
      now.waves = now.waves
        .map((one, index) => {
          const hurry = full && index === 0 ? Math.max(1, wave / gap) : 1;
          return { ...one, age: one.age + seconds * hurry };
        })
        .filter(({ age }) => age < wave);
    },
    draw(scene) {
      if (scene.still) [fresh, passed] = [true, 0];
      render(scene, scene.still ? start() : now);
    },
    press(x, y, { settings, height }) {
      if (settings.clickEffect) strike(x / height, y / height);
      now.held = holds?.(settings) ?? false;
      return now.held;
    },
    letGo() {
      now.held = false;
    },
    // Asked by a button, a click comes wherever it is told, or somewhere in the middle of the box.
    act(_name, { width, height }, at) {
      const [x, y] = [0.2 + 0.6 * scatter(now.time * 9), 0.45 + 0.4 * scatter(now.time * 9, 1)];
      strike(at ? at.x / height : (x * width) / height, at ? at.y / height : y);
    },
    save: () => structuredClone(now),
    restore(saved) {
      now = { ...now, ...structuredClone(saved as LightMoment) };
      fresh = true;
    },
    release() {
      for (const one of [sheet, halo, spare]) one?.release();
      part.release();
      blur.release();
      surface.release();
    },
  };
};

/** A part that draws with light and keeps a state of its own, for `statePainter`. */
export interface StatePart<S, L, M> {
  paint(frame: LightFrame<S>, state: M): void;
  prepare?(scene: BackgroundScene<S>, state: M): void;
  release(): void;
  /** A press, in box heights. True when it took hold of something. */
  press?(x: number, y: number, scene: BackgroundScene<L>, state: M): boolean;
  letGo?(scene: BackgroundScene<L>, state: M): void;
  act?(state: M, scene: BackgroundScene<L>): void;
}

/**
 * A painter with light for a background whose own settings `toLight` tells in the light pass's
 * names. Its state is `start()`, plain values and lists of numbers only, so a download carries on
 * from a copy; a press can take hold of something in it.
 */
export const statePainter =
  <L, S extends LightLook, M extends object>(
    toLight: (look: L) => S,
    colors: (look: L) => string[],
    setUp: (gl: WebGL2RenderingContext) => StatePart<S, L, M> | undefined,
    start: () => M,
    options: Parameters<typeof lightPainter>[2] = {},
  ): CreatePainter<L> =>
  (canvas) => {
    const state = start();
    let part: StatePart<S, L, M> | undefined;
    const painter = lightPainter<S>(
      canvas,
      (gl) => {
        const made = setUp(gl);
        part = made;
        return (
          made && {
            colors: () => [],
            paint: (frame) => made.paint(frame, state),
            prepare: (scene) => made.prepare?.(scene, state),
            release: made.release,
          }
        );
      },
      options as never,
    );
    if (!painter) return undefined;
    const lit = (scene: BackgroundScene<L>) => ({ ...scene, settings: toLight(scene.settings) });
    const { detail, ownQuiet, writes, release } = painter;
    return {
      ownQuiet,
      writes,
      release,
      colors,
      detail: (look) => (typeof detail === "function" ? detail(toLight(look)) : 1),
      ready: async (look) => painter.ready?.(look && toLight(look)),
      prepare: (scene) => painter.prepare?.(lit(scene)),
      advance: (seconds, scene) => painter.advance(seconds, lit(scene)),
      draw: (scene) => painter.draw(lit(scene)),
      press(x, y, scene) {
        // Taking hold of something still sends the click's light out.
        const held = part?.press?.(x / scene.height, y / scene.height, scene, state) ?? false;
        return (painter.press?.(x, y, lit(scene)) ?? false) || held;
      },
      letGo: (scene) => part?.letGo?.(scene, state),
      act: (_name, scene) => part?.act?.(state, scene),
      save: () => structuredClone({ light: painter.save(), state }),
      restore(saved, scene) {
        const { light, state: own } = structuredClone(saved) as { light: unknown; state: M };
        Object.assign(state, own);
        painter.restore(light, lit(scene));
      },
    };
  };
