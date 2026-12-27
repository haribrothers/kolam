// An upright beam that lands on a card, flares along its top edge and pours over both corners as
// fading sheets of light. All of it is worked out for each pixel from a few distances: to the
// beam, to the card's top, to its outline and below its corners. The card is found in the page
// every frame, so the light follows it when it moves, scrolls or changes size.
import type { BackgroundPainter, BackgroundScene } from "../../lib/background/background";
import { shaderProgram } from "../../lib/background/background";
import {
  hushKit,
  hushValues,
  type LightFrame,
  lightFragment,
  lightPainter,
  noiseKit,
} from "../../lib/light-pass/light-pass";
import { tokenColor } from "../../system/color";
import type { LightPourLook } from "./styles";

type Look = LightPourLook & { speed: number };

// uCard: the card's left, top, right and foot, in box heights. uShape: its corner's radius, and
// 0 with no card, 1 with one in the page and 2 with one this picture must draw itself.
// uBeam: where it falls, its width, flare, spread. uPour: spill, haze, specks, streaks.
// uAir: dot texture, how far the entrance has run along the light, breath, coarse.
const pour = `${lightFragment}${noiseKit}${hushKit}
uniform vec4 uCard, uBeam, uPour, uAir, uReveal;
uniform vec3 uPanel;
uniform vec2 uShape;
uniform float uBox;
uniform sampler2D uImage;
float bell(float x) { return exp(-x * x); }
float outline(vec2 p) {
  vec2 h = 0.5 * (uCard.zw - uCard.xy) - uShape.x, d = abs(p - 0.5 * (uCard.xy + uCard.zw)) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uShape.x;
}
// A click's wave runs down the beam, then out along the top and down the sides: s is how far
// along that path a place is.
float waveAt(float s) {
  float w = 0.0;
  for (int k = 0; k < 3; k++) if (uWaves[k].z > 0.0) {
    float age = uWaves[k].z;
    float keep = smoothstep(0.0, 0.35, age) * exp(-0.8 * age) * (k == 0 ? smoothstep(0.35, 0.0, uWaves[2].z) : 1.0);
    w += bell((s - age * 1.2) / 0.07) * keep;
  }
  return w;
}
float shown(float s) { return smoothstep(uAir.y, uAir.y - 0.12, s); }
void main() {
  vec2 p = at();
  float t = uCard.y, l = uCard.x, r = uCard.z, x0 = uBeam.x;
  float card = uShape.y > 0.5 ? outline(p) : 1.0;
  float above = t - p.y, d = p.x - x0, ad = abs(d);
  // Brighter as it nears where it lands.
  float fell = smoothstep(0.0, max(t, 0.05), p.y), down = 0.65 + 0.35 * fell;
  // A white-hot thread at the top that thickens as it falls, then flares like a trumpet just
  // above the card.
  float bellOf = pow(0.05 / (max(above, 0.0) + 0.05), 1.5);
  float w = uBeam.y * (0.7 + 1.3 * fell) * (1.0 + 1.5 * bellOf), wide = uBeam.y / 0.0016;
  float inBeam = smoothstep(-0.004, 0.002, above) * shown(p.y);
  float ray = 1.0 + 1.4 * waveAt(p.y);
  float core = bell(d / w) * inBeam * down * ray;
  // A coloured glow some 60 px across round the core, all the way up, and the top of the box
  // above the beam lit by it.
  float glow = (0.55 * bell(d / (w * 3.0 + 0.004)) + 0.4 * exp(-ad / (0.02 * pow(wide, 0.8)))) * smoothstep(-0.05, 0.004, above) * shown(p.y) * down * ray;
  // On a light page it fades sooner, so the page isn't washed over.
  glow += 0.3 * exp(-p.y / (uDark > 0.5 ? 0.2 : 0.08)) * exp(-ad / (uDark > 0.5 ? 0.3 : 0.12)) * shown(0.0);
  // Where it lands it blooms: a fan of light above the card, as wide as it and a third of the
  // box high, brightest where the beam strikes.
  float spanAll = max(r - l, 0.05);
  vec2 fan = vec2(d / (0.5 * spanAll * (0.5 + 0.5 * uBeam.w)), max(above, 0.0) / (0.06 + 0.24 * uBeam.z));
  float bloom = (0.55 * exp(-3.0 * length(fan)) + 0.9 * exp(-length(vec2(d, above * 1.4)) / 0.025)) * smoothstep(-0.05, 0.004, above) * min(uBeam.z, 1.5) * shown(t) * ray;
  // Just above the card the beam opens like a trumpet, hot in its middle.
  float trumpet = uBeam.z * bellOf * bell(d / (0.003 + 0.08 * uBeam.z * bellOf * bellOf + 0.6 * uBeam.y)) * inBeam * ray;
  // The line along the top: brightest where the beam lands, and still lit at the corners.
  float along = abs(p.x - x0), dy = p.y - t, span = max(r - l, 0.05);
  float run = exp(-along / (0.28 * uBeam.w * span + 0.02));
  float onTop = smoothstep(l - 0.012, l + 0.004, p.x) * smoothstep(r + 0.012, r - 0.004, p.x);
  float topLit = (1.0 + 1.6 * waveAt(t + along)) * shown(t + along);
  // White across the whole edge, fading only toward the corners, with a coloured halo above.
  float corner = 0.45 + 0.55 * smoothstep(0.0, 0.15 * span, min(p.x - l, r - p.x));
  float line = (bell(dy / 0.0032) + 0.35 * exp(-abs(dy) / 0.008)) * (0.7 + 0.3 * run) * corner * onTop * topLit;
  float fringe = exp(-max(-dy, 0.0) / (0.014 + 0.035 * run * uBeam.w)) * smoothstep(0.004, -0.002, dy) * (0.45 + 0.55 * run) * onTop * topLit;
  fringe *= mix(1.0, 0.35 + 1.3 * soft(vec2(along * 14.0 - uTime * 0.7, dy * 260.0), 4), min(uPour.w * 0.6, 1.0));
  // Over each corner and down the side as a sheet that widens and fades as it falls; the side
  // nearer the beam has more.
  float sheet = 0.0, bend = 0.0, sideRim = 0.0;
  for (int k = 0; k < 2; k++) {
    float edge = k == 0 ? l : r;
    float outside = k == 0 ? edge - p.x : p.x - edge;
    float near = abs(edge - x0);
    float power = 1.8 * uPour.x * mix(1.0, 0.4, clamp(near / span, 0.0, 1.0));
    float fall = p.y - t;
    float s = t + near + max(fall, 0.0);
    float lit = (1.0 + 1.6 * waveAt(s)) * shown(s) * power;
    // On a light page the sheets are drawn narrower, so they stay crisp as ink.
    float spread = (0.006 + (0.08 + 0.08 * uPour.x) * max(fall, 0.0)) * (uDark > 0.5 ? 1.0 : 0.5);
    float across = exp(-max(outside, 0.0) / spread) * smoothstep(-0.006, 0.0015, outside);
    float hang = smoothstep(-0.006, 0.01, fall) * exp(-max(fall, 0.0) / (0.06 + 0.32 * uPour.x));
    float streak = soft(vec2(outside * 240.0 / (1.0 + 8.0 * max(fall, 0.0)), fall * 5.0 - uTime * 0.9), 3);
    sheet += 2.6 * (1.0 + 0.8 * exp(-max(fall, 0.0) / 0.05)) * across * hang * lit * mix(1.0, 0.35 + 1.3 * streak * streak, min(uPour.w * 0.6, 1.0));
    bend += exp(-length((p - vec2(edge, t)) * vec2(1.0, 0.6)) / 0.02) * lit;
    sideRim += smoothstep(0.0, 0.01, fall) * exp(-max(fall, 0.0) / (0.1 + 0.3 * uPour.x)) * lit * step(0.0, (k == 0 ? -1.0 : 1.0) * (p.x - 0.5 * (l + r)));
  }
  float rim = 0.0;
  if (uShape.y > 0.5) rim = bell(card / 0.0018) * (0.6 * line / max(bell(dy / 0.0026), 1e-3) * step(abs(dy), 0.004) + 0.8 * sideRim + 0.06);
  // A soft haze round the beam and the splash, and thin smoke lit beside the beam.
  float haze = uPour.y * (0.22 * exp(-ad / 0.07) * inBeam * down + 0.35 * exp(-length(vec2(along / (1.0 + uBeam.w), dy * 2.2)) / 0.09) * shown(t));
  float smoke = 0.0;
  if (ad < 0.6 && above > -0.15) {
    // Soft clouds of lit smoke in a band round the beam: a slowly rising, swirled noise.
    vec2 q = vec2(d * 4.5, p.y * 2.2 - uTime * 0.08);
    float n = soft(q + 1.4 * vec2(soft(q * 1.3, 6), soft(q * 1.1 + 3.0, 7)), 5);
    smoke = smoothstep(0.25, 0.7, n) * exp(-ad / (uDark > 0.5 ? 0.15 : 0.06)) * smoothstep(-0.15, -0.02, above) * down * shown(p.y) * uPour.y * (uDark > 0.5 ? 2.4 : 0.8);
  }
  // The dots of a faint texture in the glow, a few px apart.
  vec2 g = p * uBox / 5.0;
  float dots = smoothstep(0.34, 0.16, length(fract(g) - 0.5));
  float softLight = (glow + bloom + haze + fringe * 0.9 + sheet + smoke) * mix(1.0, 0.65 + 0.7 * dots, uAir.x * 0.5);
  // Glittering specks drift down in the light.
  vec2 sg = p * 22.0 + vec2(0.0, -uTime * 0.35);
  ivec3 cell = ivec3(ivec2(floor(sg)), 11);
  float own = rnd(cell);
  vec2 spot = vec2(rnd(cell + ivec3(0, 0, 1)), rnd(cell + ivec3(0, 0, 2))) * 0.7 + 0.15;
  float size = 0.08 + 0.09 * rnd(cell + ivec3(0, 0, 3));
  float speck = smoothstep(size, size * 0.25, length(fract(sg) - spot)) * step(1.0 - 0.3 * uPour.z * uAir.w, own);
  speck *= (0.55 + 0.45 * sin(uTime * (0.8 + own) * 2.0 + own * 50.0)) * clamp((glow + haze + sheet + fringe + smoke) * 2.2, 0.0, 1.0);
  vec2 hand = p - uPointer.xy;
  float near = exp(-dot(hand, hand) / (uReach * uReach * 2.0)) * min(uPointer.z, 1.5);
  softLight *= 1.0 + 0.9 * near;
  float hot = clamp(core + trumpet + line + 0.6 * bend + 0.4 * rim + 0.5 * bloom * bloom, 0.0, 1.0);
  float light = (core * 1.2 + trumpet * 1.3 + line * 2.0 + bend * 1.1 + rim + softLight + speck * (2.2 + 2.0 * near)) * uAir.z;
  light *= 1.0 - 0.9 * hush(p * uBox);
  // Nothing falls on the card: it stays dark and sharp under its own content.
  light *= smoothstep(-0.0015, 0.0015, card);
  vec3 hue = uColors[0], white = uColors[1];
  if (uReveal.x > 0.5) {
    vec3 picture = texture(uImage, p / vec2(uResolution.x / uResolution.y, 1.0)).rgb;
    float m = exp(-dot(hand, hand) / (0.05 * uReveal.y * uReveal.y)) * min(uPointer.z, 1.0) * uReveal.z * clamp(0.25 + softLight * 2.0, 0.0, 1.0);
    hue = mix(hue, picture, m);
    light += m * 0.5 * smoothstep(-0.0015, 0.0015, card);
  }
  if (uDark > 0.5) o = vec4(mix(hue, white, hot) * light, 1);
  else {
    float a = 1.0 - exp(-1.7 * light);
    o = vec4(mix(hue, hue * 0.7, hot * 0.5) * a, a);
  }
  // A picture made without the page draws the card itself.
  if (uShape.y > 1.5 && card < 0.0) {
    float edge = smoothstep(-0.0015, 0.0, card);
    o = mix(vec4(uPanel, 1), o, edge);
  }
}`;

/** The card's left, top, right, foot and corner radius, in box heights. */
type Card = [number, number, number, number, number];
const radii = new WeakMap<Element, number>();

export const createPour = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<LightPourLook> | undefined => {
  let card: Card | undefined;
  let drawn = false;
  /** Finds the card in the page, where it is now. A picture made without the page keeps the last. */
  const find = (height: number) => {
    const host = canvas.parentElement?.parentElement;
    if (!host) return;
    const target = host.querySelector("[data-light-target]");
    const box = host.getBoundingClientRect();
    const at = target?.getBoundingClientRect();
    if (!target || !at || at.width < 1 || at.bottom < box.top || at.top > box.bottom) {
      card = undefined;
      return;
    }
    let radius = radii.get(target);
    if (radius === undefined) {
      radius = Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
      radii.set(target, radius);
    }
    const h = Math.max(1, height);
    card = [
      (at.left - box.left) / h,
      (at.top - box.top) / h,
      (at.right - box.left) / h,
      (at.bottom - box.top) / h,
      Math.min(radius, at.width / 2, at.height / 2) / h,
    ];
  };
  let image: WebGLTexture | null = null;
  let source = "";
  let ready = false;

  const base = lightPainter<Look>(
    canvas,
    (gl) => {
      const program = shaderProgram(gl, pour);
      if (!program) return undefined;
      const load = (src: string) => {
        source = src;
        ready = false;
        if (!src) return;
        const picture = new Image();
        picture.crossOrigin = "anonymous";
        picture.onload = () => {
          if (source !== src || gl.isContextLost()) return;
          image ??= gl.createTexture();
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, image);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
          ready = true;
        };
        picture.src = src;
      };
      return {
        colors: (look) => [tokenColor(look.color), tokenColor(look.color2)],
        paint(frame: LightFrame<Look>) {
          const { now, scene, use, cover, sheet, gl: pen } = frame;
          const { settings: look, width, height, palette, still } = scene;
          if (look.revealSrc !== source) load(look.revealSrc);
          find(height);
          const wide = width / Math.max(1, height);
          const free = !card;
          // With no card it lands on a ledge of light down the middle, as far down as `landing` says.
          const foot = 0.08 + 0.92 * look.landing;
          const [l, t, r, b, radius] = card ?? [
            wide * look.position - 0.28 * wide,
            foot,
            wide * look.position + 0.28 * wide,
            foot + 0.5,
            0,
          ];
          const x = Math.min(r - 0.04, Math.max(l + 0.04, wide * look.position));
          const ground = palette.ground.map((one) => one / 255);
          const text = palette.text.map((one) => one / 255);
          const breath = 1 - 0.22 * look.breathe * (0.5 - 0.5 * Math.cos(now.age * 0.9));
          pen.activeTexture(pen.TEXTURE1);
          pen.bindTexture(pen.TEXTURE_2D, ready ? image : null);
          use(program, {
            ...hushValues(scene),
            uCard: [l, t, r, b],
            uShape: [radius, free ? 0 : canvas.isConnected ? 1 : 2],
            uBeam: [x, 0.0016 * look.beamWidth, look.flare, look.spread],
            uPour: [look.spill, look.haze, look.specks, look.streaks],
            uAir: [
              look.dotTexture,
              still || !look.entrance ? 99 : now.age * 1.5,
              breath,
              scene.coarse ? 0.6 : 1,
            ],
            uReveal: [ready && look.revealSrc ? 1 : 0, look.revealSize, look.revealOpacity, 0],
            uPanel: ground.map((one, i) => one + ((text[i] ?? 0) - one) * 0.06),
            uBox: height,
            uImage: 1,
          });
          cover(sheet);
          drawn = true;
        },
        release() {
          program.release();
          if (image) gl.deleteTexture(image);
        },
      };
    },
    { rest: 20, wave: 2.6, gap: 0.35 },
  );
  if (!base) return undefined;
  const flowing = (scene: BackgroundScene<LightPourLook>): BackgroundScene<Look> => ({
    ...scene,
    settings: { ...scene.settings, speed: scene.settings.flow },
  });
  return {
    ...base,
    colors: (look) => base.colors({ ...look, speed: look.flow }),
    ready: async (settings) => base.ready?.(settings && { ...settings, speed: settings.flow }),
    prepare: (scene) => base.prepare?.(flowing(scene)),
    advance: (seconds, scene) => base.advance(seconds, flowing(scene)),
    draw: (scene) => base.draw(flowing(scene)),
    press: (x, y, scene) => base.press?.(x, y, flowing(scene)) ?? false,
    act: (name, scene, at) => base.act?.(name, flowing(scene), at),
    save: () => ({ light: base.save(), card: drawn ? card : undefined }),
    restore(saved, scene) {
      const { light, card: kept } = (saved ?? {}) as { light?: unknown; card?: Card };
      card = kept;
      base.restore(light, flowing(scene));
    },
    detail: (look) =>
      typeof base.detail === "function" ? base.detail({ ...look, speed: look.flow }) : 1,
  };
};
