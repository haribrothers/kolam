// What the transitions share. Each slide is drawn as the page shows it, its ground, image and
// title, onto a picture the shader reads; the change runs over the real slides, and between
// changes the canvas is empty and the real slide shows.
import {
  type BackgroundPainter,
  type BackgroundScene,
  shaderPicture,
  shaderSurface,
  tokenSeconds,
} from "../../lib/background/background";
import type { ImageMorphLook } from "./styles";

/**
 * The start of every transition's shader. `uFrom` and `uTo` are the two slides, `uDone` how far the
 * change is, 0 to 1, and `uWay` 1 forwards or -1 back. `uv()` is the pixel from the top left, 0 to
 * 1; `split(t, uv, d)` reads a slide moved by `d`, its colours apart by the fringe.
 */
export const morphHead = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uFrom, uTo;
uniform vec2 uSize;
uniform float uDone, uWay, uStrength, uScale, uFringe, uSeed, uTime, uShine;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 3.7) + 0.15 * noise(p * 4.3 + 1.9); }
vec2 uv() { return vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize; }
vec4 split(sampler2D t, vec2 p, vec2 d) {
  vec2 s = d * uFringe * 0.6;
  vec4 g = texture(t, p + d);
  return vec4(texture(t, p + d + s).r, g.g, texture(t, p + d - s).b, g.a);
}
`;

/** A slide drawn as the page shows it, at the canvas's size. */
const drawSlide = (slide: Element, box: DOMRect, canvas: HTMLCanvasElement, ratio: number) => {
  const sheet = document.createElement("canvas");
  Object.assign(sheet, { width: canvas.width, height: canvas.height });
  const pen = sheet.getContext("2d");
  if (!pen) return undefined;
  pen.scale(ratio, ratio);
  pen.fillStyle = getComputedStyle(slide).backgroundColor;
  pen.fillRect(0, 0, box.width, box.height);
  for (const image of slide.querySelectorAll("img")) {
    const { naturalWidth: wide, naturalHeight: high } = image;
    if (!image.complete || wide === 0) return undefined;
    const at = image.getBoundingClientRect();
    // As object-fit: cover crops it, within its rounded corners.
    const fit = Math.max(at.width / wide, at.height / high);
    const [sw, sh] = [at.width / fit, at.height / fit];
    pen.save();
    pen.beginPath();
    pen.roundRect(
      at.left - box.left,
      at.top - box.top,
      at.width,
      at.height,
      Number.parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0,
    );
    pen.clip();
    pen.drawImage(
      image,
      (wide - sw) / 2,
      (high - sh) / 2,
      sw,
      sh,
      at.left - box.left,
      at.top - box.top,
      at.width,
      at.height,
    );
    pen.restore();
  }
  // Its title, a line at a time where the page breaks it.
  for (const title of slide.querySelectorAll<HTMLElement>("[data-title]")) {
    const { font, color, letterSpacing, lineHeight } = getComputedStyle(title);
    Object.assign(pen, { font, letterSpacing, fillStyle: color, textBaseline: "top" });
    const range = document.createRange();
    const text = title.firstChild;
    if (!text?.textContent) continue;
    let line = "";
    let top = Number.NaN;
    let left = 0;
    const tall = Number.parseFloat(lineHeight) || title.getBoundingClientRect().height;
    const write = () =>
      line &&
      pen.fillText(
        line.trimEnd(),
        left - box.left,
        top - box.top + (tall - Number.parseFloat(font.match(/[\d.]+px/)?.[0] ?? "16")) / 2,
      );
    for (let i = 0; i < text.textContent.length; i++) {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const [rect] = range.getClientRects();
      if (!rect) continue;
      // A new line where the letter sits lower than the last; the first letter starts one.
      if (!(Math.abs(rect.top - top) <= 2)) {
        write();
        [line, top, left] = ["", rect.top, rect.left];
      }
      line += text.textContent[i];
    }
    write();
  }
  return sheet;
};

/** Draws one transition between slides, or nothing without WebGL2. */
export const morphPainter =
  (fragment: string, drags = false) =>
  (canvas: HTMLCanvasElement): BackgroundPainter<ImageMorphLook> | undefined => {
    const surface = shaderSurface(canvas, morphHead + fragment);
    const gl = canvas.getContext("webgl2");
    const root = canvas.closest<HTMLElement>("[data-slot=image-morph]");
    if (!surface || !gl || !root) return undefined;
    const held = new Map<number, { texture: WebGLTexture; key: string }>();
    /** At rest, held by the hand, running on to the next slide, or springing back. */
    let state: "rest" | "drag" | "run" | "back" = "rest";
    let from = 0;
    let to: number | undefined;
    let way = 1;
    /** How far the change is, 0 to 1, whether it eases, and seconds since the page turned. */
    let done = 0;
    let eases = true;
    let since = 99;
    let time = 0;
    let drawn = false;
    let grab: { x: number; by: number } | undefined;
    const slides = () => root.querySelectorAll<HTMLElement>("[data-slide]");
    const lasts = (look: ImageMorphLook) =>
      tokenSeconds(canvas, "--duration-slower", 0.48) * look.duration;

    /** A slide as a picture in a texture unit, made again when the box or the theme changes. */
    const take = (index: number, unit: number, scene: BackgroundScene<ImageMorphLook>) => {
      const slide = slides()[index];
      const key = `${canvas.width} ${canvas.height} ${scene.palette.text} ${scene.palette.ground}`;
      const kept = held.get(index);
      gl.activeTexture(gl.TEXTURE0 + unit);
      if (kept?.key === key) {
        gl.bindTexture(gl.TEXTURE_2D, kept.texture);
        return true;
      }
      const sheet = slide && drawSlide(slide, root.getBoundingClientRect(), canvas, scene.ratio);
      const texture = sheet && shaderPicture(gl, unit, sheet);
      if (!texture) return false;
      if (kept) gl.deleteTexture(kept.texture);
      held.set(index, { texture, key });
      return true;
    };

    /** The slide `by` from the one on show, or none past the ends without a loop. */
    const beside = (look: ImageMorphLook, by: number) => {
      const next = look.index + by;
      if (!look.loop && (next < 0 || next >= look.count)) return undefined;
      return (next + look.count) % look.count;
    };

    return {
      ownQuiet: true,
      colors: () => [],
      advance(seconds, { settings: look, pointer, width, rtl }) {
        time += seconds;
        since += seconds;
        const step = seconds / lasts(look);
        if (state === "drag" && grab) {
          // The edge follows the hand; which way it is first pulled says which slide comes in.
          const pulled = (grab.x - pointer.x) * (rtl ? -1 : 1);
          const next = beside(look, pulled > 0 ? 1 : -1);
          if (grab.by === 0 && Math.abs(pulled) > 6 && next !== undefined)
            [grab.by, from, to, way] = [pulled > 0 ? 1 : -1, look.index, next, pulled > 0 ? 1 : -1];
          if (grab.by !== 0)
            done = Math.max(0, Math.min(1, (pulled * grab.by * look.dragPull) / width));
        } else if (state === "run") {
          done = Math.min(1, done + step);
          if (done >= 1 && since >= lasts(look)) state = "rest";
        } else if (state === "back") {
          done = Math.max(0, done - step * 1.6);
          if (done <= 0) [state, to] = ["rest", look.index];
        }
      },
      press(x, _y, { settings: look }) {
        if (!drags || state !== "rest" || look.count < 2) return false;
        [state, grab, eases] = ["drag", { x, by: 0 }, false];
        return true;
      },
      letGo() {
        const by = grab?.by ?? 0;
        grab = undefined;
        if (state !== "drag") return;
        if (by === 0) state = "rest";
        else if (done > 1 / 3) {
          // Past a third it runs on, and the page turns now; the drawing holds the new slide until
          // the real one shows.
          [state, since] = ["run", 0];
          root.dispatchEvent(new CustomEvent("morph-turn", { detail: by }));
        } else state = "back";
      },
      draw(scene) {
        const { settings: look, still } = scene;
        to ??= look.index;
        if (look.index !== to && (state === "rest" || state === "run")) {
          // A turn asked by a button, a key, a swipe or the code.
          [from, to, way, done, eases, since, state] = [
            to,
            look.index,
            look.way,
            0,
            true,
            0,
            "run",
          ];
        }
        root.style.setProperty("--morph-length", `${lasts(look)}s`);
        root.toggleAttribute("data-drawn", !still);
        // The slide on show drifts and grows slowly; the others wait where they began.
        const grow = look.idleDrift * 0.08 * (0.5 - 0.5 * Math.cos(since * 0.3));
        for (const [index, slide] of slides().entries()) {
          const image = slide.querySelector("img");
          if (image)
            image.style.transform =
              index === look.index && look.idleDrift > 0 && !still
                ? `scale(${1 + grow}) translateX(${look.idleDrift * 2 * Math.sin(since * 0.2)}%)`
                : "";
        }
        const moving = !still && state !== "rest" && (state !== "drag" || grab?.by !== 0);
        const ready = moving && to !== undefined && take(from, 0, scene) && take(to, 1, scene);
        if (!ready) {
          if (drawn) {
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
          }
          drawn = false;
          // At rest it reads the slides on either side, one a frame, so the next change starts at once.
          if (!still && state === "rest")
            for (const index of [beside(look, 1), beside(look, -1)])
              if (index !== undefined && !held.has(index)) {
                take(index, 2, scene);
                break;
              }
          return;
        }
        drawn = true;
        surface.set({
          uFrom: 0,
          uTo: 1,
          uSize: [canvas.width, canvas.height],
          uDone: eases ? done * done * (3 - 2 * done) : done,
          uWay: way,
          uStrength: look.strength,
          uScale: look.scale,
          uFringe: look.fringe,
          uSeed: look.seed,
          uTime: time,
          uShine: look.shine,
        });
        surface.draw();
      },
      save: () => ({ state: state === "drag" ? "back" : state, from, to, done, since, way, time }),
      restore(saved) {
        ({ state, from, to, done, since, way, time } = saved as {
          state: typeof state;
          from: number;
          to: number;
          done: number;
          since: number;
          way: number;
          time: number;
        });
      },
      release() {
        root.removeAttribute("data-drawn");
        for (const one of held.values()) gl.deleteTexture(one.texture);
        surface.release();
      },
    };
  };
