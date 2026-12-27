// What the styles of the ripple share: the picture, read from the real image or drawn from the real
// words, the pointer and the clicks that move it, and a canvas that stays empty while nothing moves,
// so the plain image shows, as sharp as it is.
import {
  type BackgroundPainter,
  type BackgroundScene,
  imagePixels,
  pixelRatio,
  shaderPicture,
  shaderSurface,
} from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import type { ImageRippleLook } from "./styles";

type Values = Record<string, number | readonly number[]>;

/** What a style is told each frame. Places are in CSS px from the card's top left corner. */
export interface RippleFrame {
  look: ImageRippleLook;
  width: number;
  height: number;
  seconds: number;
  /** The pointer, whether it moves the picture now, and how fast it goes in px a second. */
  x: number;
  y: number;
  on: boolean;
  speed: number;
}

/** One style of the ripple: its shader's `main` and the moment it keeps. */
export interface RippleStyle<M> {
  fragment: string;
  start(look: ImageRippleLook): M;
  advance(moment: M, frame: RippleFrame): void;
  /** A press at a place; `strong` when it is a click's own, bigger movement. */
  press(moment: M, frame: RippleFrame, strong: boolean): void;
  /** Its uniforms; a texture of its own goes in unit 1. */
  values(moment: M, frame: RippleFrame, gl: WebGL2RenderingContext): Values;
  /** Whether anything is moved: at rest the canvas is cleared once and nothing more is drawn. */
  busy(moment: M, frame: RippleFrame): boolean;
  /** The part that moves, as left, top, right and bottom; the whole box when left out. */
  bounds?(moment: M, frame: RippleFrame): readonly number[];
  /** The share of the canvas's pixels it draws. */
  detail?(look: ImageRippleLook): number;
}

/**
 * The start of every style's shader. `here()` is the pixel in CSS px from the card's top left;
 * `pic(p)` is the picture there, in greys when asked, and nothing off the card; `bent(p, d)` is the
 * picture moved by `d`, its colours split along it by the fringe. Write `o`, premultiplied.
 */
export const rippleHead = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uPicture;
uniform vec2 uBox, uCover;
uniform float uPx, uTime, uGray, uFringe, uInset, uText;
uniform vec3 uGlint, uTint;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 here() { return vec2(gl_FragCoord.x, (uBox.y + 2.0 * uInset) * uPx - gl_FragCoord.y) / uPx - uInset; }
vec4 pic(vec2 p) {
  vec2 uv = (p / uBox - 0.5) * uCover + 0.5;
  vec4 c = texture(uPicture, uv);
  if (uText < 0.5) c *= step(0.0, min(min(p.x, p.y), min(uBox.x - p.x, uBox.y - p.y)));
  return vec4(mix(c.rgb, vec3(dot(c.rgb, vec3(0.3, 0.59, 0.11))), uGray), c.a);
}
vec4 bent(vec2 p, vec2 d) {
  vec2 s = d * uFringe * 0.25;
  vec4 g = pic(p - d);
  return vec4(pic(p - d - s).r, g.g, pic(p - d + s).b, g.a);
}
`;

/** Draws one style of the ripple, or nothing without WebGL2. */
export const ripplePainter =
  <M>(style: RippleStyle<M>) =>
  (canvas: HTMLCanvasElement): BackgroundPainter<ImageRippleLook> | undefined => {
    const surface = shaderSurface(canvas, rippleHead + style.fragment);
    const gl = canvas.getContext("webgl2");
    const root = canvas.closest<HTMLElement>("[data-slot=image-ripple]");
    const real = () => root?.querySelector<HTMLElement>("[data-ripple]");
    if (!surface || !gl || !root) return undefined;
    let moment: M | undefined;
    let picture: WebGLTexture | undefined;
    let key = "";
    let cover = [1, 1];
    let drawn = false;
    let time = 0;
    let pressed: [number, number] | undefined;

    /** The card inside the box: the box itself, or less when torn pieces may fly round it. */
    // A torn card whose pieces may fly over the page draws on a layer 48 px larger all round.
    let edge = 0;
    const inset = () => edge;
    const frameOf = (scene: BackgroundScene<ImageRippleLook>, seconds: number): RippleFrame => {
      const { settings: look, width, height, pointer, still } = scene;
      edge =
        look.style === "turbulence" && look.reach === "page" && look.target === "image" ? 48 : 0;
      return {
        look,
        width: width - 2 * edge,
        height: height - 2 * edge,
        seconds,
        x: pointer.x - edge,
        y: pointer.y - edge,
        on: !still && pointer.inside && look.trigger !== "click",
        speed: Math.hypot(pointer.vx, pointer.vy) * 2,
      };
    };

    /** The words as the page draws them, on a canvas of the box's size. */
    const words = (
      { width, height, ratio }: BackgroundScene<ImageRippleLook>,
      text: HTMLElement,
    ) => {
      const sheet = document.createElement("canvas");
      Object.assign(sheet, { width: canvas.width, height: canvas.height });
      const pen = sheet.getContext("2d");
      if (!pen) return undefined;
      const { font, color, letterSpacing, direction } = getComputedStyle(text);
      pen.scale(ratio, ratio);
      Object.assign(pen, { font, letterSpacing, direction, fillStyle: color });
      Object.assign(pen, { textAlign: "center", textBaseline: "alphabetic" });
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("x");
      pen.fillText(text.textContent ?? "", width / 2, height / 2 + (up - down) / 2);
      return sheet;
    };

    /** Reads the picture when it is first needed and when it changes. */
    const ready = (scene: BackgroundScene<ImageRippleLook>): boolean => {
      const { settings, width, height, ratio } = scene;
      const element = real();
      const image = element instanceof HTMLImageElement ? element : undefined;
      const pixels = image && imagePixels(image);
      if (!element || (image && !pixels)) return false;
      const now = JSON.stringify(
        image
          ? image.currentSrc
          : [settings.text, getComputedStyle(element).font, width, height, ratio],
      );
      if (now !== key) {
        key = now;
        if (picture) gl.deleteTexture(picture);
        const source = pixels ?? words(scene, element);
        picture = source && shaderPicture(gl, 0, source);
      }
      // The share of the image that shows, as object-fit: cover crops it.
      const edge = inset();
      const shape = image
        ? image.naturalWidth / image.naturalHeight / ((width - 2 * edge) / (height - 2 * edge))
        : 1;
      cover = [Math.min(1, 1 / shape), Math.min(1, shape)];
      return picture !== undefined;
    };

    return {
      ownQuiet: true,
      colors: (look) => [look.glintColor, look.tint].map(tokenColor),
      detail: (look) =>
        style.detail?.(look) ??
        (look.quality === "low"
          ? 0.5
          : look.quality === "high"
            ? 1
            : Math.max(0.75, 1 / pixelRatio())),
      advance(seconds, scene) {
        const { settings: look } = scene;
        time += seconds * look.speed;
        moment ??= style.start(look);
        const frame = frameOf(scene, seconds);
        // A click moves it where the trigger takes clicks, and always where it has a click's own.
        if (pressed && (look.trigger !== "hover" || look.clickEffect)) {
          const [x, y] = pressed;
          const edge = (scene.width - frame.width) / 2;
          style.press(moment, { ...frame, x: x - edge, y: y - edge }, look.clickEffect);
        }
        pressed = undefined;
        style.advance(moment, frame);
      },
      press(x, y) {
        pressed = [x, y];
        return false;
      },
      draw(scene) {
        const { settings: look, palette, width, height, ratio, still } = scene;
        moment ??= style.start(look);
        const frame = frameOf(scene, 0);
        const busy = !still && ready(scene) && style.busy(moment, frame);
        root.toggleAttribute("data-rippling", busy);
        // At rest the last frame is an empty one, and nothing is drawn after it.
        if (!busy && !drawn) return;
        drawn = busy;
        if (!busy) {
          gl.disable(gl.SCISSOR_TEST);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          return;
        }
        const [glint = [255, 255, 255], tint = glint] = palette.colors;
        surface.set({
          uPicture: 0,
          uBox: [frame.width, frame.height],
          uCover: cover,
          uPx: ratio,
          uTime: time,
          uGray: look.grayscale ? 1 : 0,
          uFringe: look.fringe,
          uInset: edge,
          uText: look.target === "text" ? 1 : 0,
          uGlint: glint.map((channel) => channel / 255),
          uTint: tint.map((channel) => channel / 255),
          ...style.values(moment, frame, gl),
        });
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, picture ?? null);
        // Only the part that moves is drawn; the rest of the canvas stays clear.
        const [left = -edge, top = -edge, right = width, bottom = height] =
          style.bounds?.(moment, frame) ?? [];
        const px = (value: number) => Math.max(0, Math.round((value + edge) * ratio));
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST);
        const [x0, x1] = [px(left), Math.min(canvas.width, px(right))];
        const [y0, y1] = [px(top), Math.min(canvas.height, px(bottom))];
        gl.scissor(x0, canvas.height - y1, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
      },
      save: () => structuredClone({ moment, time }),
      restore(saved) {
        ({ moment, time } = structuredClone(saved) as { moment: M; time: number });
      },
      release() {
        root.removeAttribute("data-rippling");
        if (picture) gl.deleteTexture(picture);
        surface.release();
      },
    };
  };
