// Draws the rippling part of an image or a heading with WebGL2, over the real one. Where nothing
// ripples an image shows through; a heading is hidden while it ripples, so it never shows twice.
import {
  type BackgroundPainter,
  type BackgroundScene,
  imagePixels,
  shaderPicture,
  shaderSurface,
} from "../../lib/background/background";
import type { ImageRippleLook } from "./styles";

/** The most drops at once, and the seconds each takes to settle. */
const most = 16;
const settles = 1.2;

// Each drop is where it fell, in px from the top left, its age and its strength. bendAt is how far
// the picture is pushed at a place, in px.
const fragmentShader = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uPicture;
uniform vec2 uBox, uCover;
uniform float uPx, uSize, uStrength, uText;
uniform int uStyle;
uniform vec4 uDrops[${most}];
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
    mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 bendAt(vec2 p) {
  vec2 bend = vec2(0);
  for (int i = 0; i < ${most}; i++) {
    vec4 drop = uDrops[i];
    if (drop.w <= 0.0) continue;
    vec2 away = p - drop.xy;
    float far = length(away);
    float life = drop.z / ${settles.toFixed(1)};
    float left = drop.w * (1.0 - life) * (1.0 - life) * smoothstep(0.0, 0.08, drop.z);
    vec2 way = away / max(far, 1.0);
    if (uStyle == 0) {
      // A ring that widens, with two smaller ones behind it.
      float ring = (far - life * uSize) / (uSize * 0.22);
      bend += way * 13.0 * left * sin(ring * 6.2) * exp(-ring * ring);
    } else if (uStyle == 1)
      bend += way * 20.0 * left * exp(-far * far / (uSize * uSize * 0.16));
    else {
      vec2 q = p / (uSize * 0.16);
      float t = drop.z * 2.2;
      bend += (vec2(noise(q + t), noise(q + vec2(9.2, 3.1) - t)) - 0.5) * 34.0 * left
        * exp(-far * far / (uSize * uSize * 0.14));
    }
  }
  return bend * uStrength;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uBox.y * uPx - gl_FragCoord.y) / uPx;
  // The grid moves a tile at a time, each a little lighter at the edge it lifts.
  vec2 at = uStyle == 1 ? (floor(p / 22.0) + 0.5) * 22.0 : p;
  vec2 bend = bendAt(at);
  float moved = length(bend);
  vec2 uv = ((p - bend) / uBox - 0.5) * uCover + 0.5;
  vec4 c = texture(uPicture, uv);
  // Water catches the light on one side of a ring.
  float light = uText > 0.5 ? 0.0 : clamp(dot(bend, vec2(-0.5, -0.8)) / 60.0, -0.12, 0.16);
  c.rgb = clamp(c.rgb + light * c.a, 0.0, 1.0);
  outColor = c * max(uText, smoothstep(0.05, 0.6, moved));
}`;

interface Drop {
  x: number;
  y: number;
  age: number;
  strength: number;
}

/** Draws the ripples, or nothing without WebGL2. */
export const createImageRipple = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<ImageRippleLook> | undefined => {
  const surface = shaderSurface(canvas, fragmentShader);
  const gl = canvas.getContext("webgl2");
  const root = canvas.closest<HTMLElement>("[data-slot=image-ripple]");
  const real = () => root?.querySelector<HTMLElement>("[data-ripple]");
  if (!surface || !gl || !root) return undefined;
  let drops: Drop[] = [];
  let last = { x: 0, y: 0, inside: false };
  let picture: WebGLTexture | undefined;
  let key = "";
  let cover = [1, 1];
  let drawn = false;

  /** The words as the page draws them, on a canvas of the box's size. */
  const words = ({ width, height, ratio }: BackgroundScene<ImageRippleLook>, text: HTMLElement) => {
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

  /** Reads the picture when the first drop needs it and when it changes. */
  const ready = (scene: BackgroundScene<ImageRippleLook>): boolean => {
    const { settings, width, height, ratio, palette } = scene;
    const element = real();
    const image = element instanceof HTMLImageElement ? element : undefined;
    const pixels = image && imagePixels(image);
    if (!element || (image && !pixels)) return false;
    const now = JSON.stringify([
      image ? image.currentSrc : [settings.text, palette.text, width, height, ratio],
    ]);
    if (now !== key) {
      key = now;
      if (picture) gl.deleteTexture(picture);
      const source = pixels ?? words(scene, element);
      picture = source && shaderPicture(gl, 0, source);
    }
    // The share of the image that shows, as object-fit: cover crops it.
    const shape = image ? image.naturalWidth / image.naturalHeight / (width / height) : 1;
    cover = [Math.min(1, 1 / shape), Math.min(1, shape)];
    return picture !== undefined;
  };

  return {
    ownQuiet: true,
    colors: () => [],
    advance(seconds, { pointer }) {
      drops = drops
        .map((drop) => ({ ...drop, age: drop.age + seconds }))
        .filter(({ age }) => age < settles);
      const moved = Math.hypot(pointer.x - last.x, pointer.y - last.y);
      if (!pointer.inside) last.inside = false;
      else if (!last.inside || moved > 22) {
        // A fast pointer makes a stronger ring, a slow one a faint one.
        const strength = last.inside ? Math.min(1, 0.35 + moved / 120) : 0.35;
        drops = [{ x: pointer.x, y: pointer.y, age: 0, strength }, ...drops].slice(0, most);
        last = { x: pointer.x, y: pointer.y, inside: true };
      }
    },
    press(x, y) {
      drops = [{ x, y, age: 0, strength: 1.6 }, ...drops].slice(0, most);
      return false;
    },
    draw(scene) {
      const { settings, width, height, ratio, still } = scene;
      // The picture is read before the first ripple, so that one isn't late.
      const rippling = !still && ready(scene) && drops.length > 0;
      root.toggleAttribute("data-rippling", rippling);
      // At rest the last frame is an empty one, and nothing is drawn after it.
      if (!rippling && !drawn) return;
      drawn = rippling;
      surface.set({
        uPicture: 0,
        uBox: [width, height],
        uCover: cover,
        uPx: ratio,
        uSize: settings.size,
        uStrength: settings.strength,
        uText: settings.target === "text" && rippling ? 1 : 0,
        uStyle: ["ripple", "grid", "turbulence"].indexOf(settings.style),
        uDrops: Array.from({ length: most }, (_, index) => {
          const drop = rippling ? drops[index] : undefined;
          return drop ? [drop.x, drop.y, drop.age, drop.strength] : [0, 0, 0, 0];
        }).flat(),
      });
      surface.draw();
    },
    save: () => ({ drops }),
    restore(saved) {
      drops = (saved as { drops: Drop[] }).drops;
    },
    release() {
      root.removeAttribute("data-rippling");
      surface.release();
    },
  };
};
