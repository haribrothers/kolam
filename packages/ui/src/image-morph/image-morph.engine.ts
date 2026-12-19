// Draws the change from one image to the next with WebGL2, over the real images. Between changes
// the canvas is empty and the real image shows.
import {
  type BackgroundPainter,
  imagePixels,
  shaderPicture,
  shaderSurface,
  tokenSeconds,
} from "../../lib/background/background";
import type { ImageMorphLook } from "./styles";

// uDone: how far the change is, 0 to 1. uWay: 1 forwards, -1 back. uCoverA and uCoverB: the share
// of each image that shows, as object-fit: cover crops it.
const fragmentShader = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uBefore, uAfter;
uniform vec2 uResolution, uCoverA, uCoverB;
uniform float uDone, uWay, uStrength, uScale;
uniform int uWipe;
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
float cloud(vec2 p) { return 0.6 * noise(p) + 0.27 * noise(p * 2.1 + 3.7) + 0.13 * noise(p * 4.3 + 1.9); }
void main() {
  vec2 uv = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uResolution;
  vec2 q = vec2(uv.x * uResolution.x / uResolution.y, uv.y) * uScale * 2.0;
  float n = cloud(q);
  vec2 push = vec2(n - 0.5, cloud(q + vec2(5.2, 1.3)) - 0.5) * uStrength;
  float shown;
  vec2 a, b;
  if (uWipe == 1) {
    // The edge runs across and drags what it passes along with it.
    float along = uWay > 0.0 ? uv.x : 1.0 - uv.x;
    float edge = along + (n - 0.5) * 0.35 * uStrength - (1.0 - uDone) * 1.5 + 0.25;
    shown = smoothstep(-0.06, 0.06, edge);
    float near = exp(-edge * edge * 30.0);
    a = uv + vec2(0.14 * uWay * near * uStrength, 0.05 * push.y * near);
    b = uv - vec2(0.14 * uWay * near * uStrength, 0.05 * push.y * near);
  } else {
    // The old image runs down as it goes; the new one runs into place.
    shown = smoothstep(n * 0.7, n * 0.7 + 0.3, uDone);
    vec2 melt = vec2(push.x * 0.3, -0.35 * n * uStrength);
    a = uv + melt * uDone;
    b = uv - melt * (1.0 - uDone);
  }
  outColor = mix(texture(uBefore, (a - 0.5) * uCoverA + 0.5), texture(uAfter, (b - 0.5) * uCoverB + 0.5), shown);
}`;

interface Held {
  texture: WebGLTexture;
  cover: [number, number];
}

/** Draws the change between images, or nothing without WebGL2. */
export const createImageMorph = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<ImageMorphLook> | undefined => {
  const surface = shaderSurface(canvas, fragmentShader);
  const gl = canvas.getContext("webgl2");
  const root = canvas.closest<HTMLElement>("[data-slot=image-morph]");
  if (!surface || !gl || !root) return undefined;
  const held = new Map<number, Held>();
  let from: number | undefined;
  let to: number | undefined;
  let age = 0;
  let drawn = false;

  const take = (index: number, unit: number, shape: number): Held | undefined => {
    const image = root.querySelectorAll("img")[index];
    const pixels = image && imagePixels(image);
    if (!pixels) return undefined;
    const wide = pixels.width / pixels.height / shape;
    const cover: Held["cover"] = [Math.min(1, 1 / wide), Math.min(1, wide)];
    const kept = held.get(index);
    const texture = kept?.texture ?? shaderPicture(gl, unit, pixels);
    if (!texture) return undefined;
    held.set(index, { texture, cover });
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    return { texture, cover };
  };

  return {
    ownQuiet: true,
    colors: () => [],
    advance(seconds) {
      age += seconds;
    },
    draw({ settings: look, width, height, still }) {
      if (to === undefined) to = look.index;
      if (look.index !== to) [from, to, age] = [to, look.index, 0];
      const lasts = tokenSeconds(canvas, "--duration-slower", 0.48);
      const done = Math.min(1, age / lasts);
      if (done >= 1 || still) from = undefined;
      const before = from === undefined ? undefined : take(from, 0, width / height);
      const after = before && take(to, 1, width / height);
      if (!before || !after) {
        // At rest it reads the images on either side, one a frame, so the next change starts at once.
        const count = root.querySelectorAll("img").length;
        const near = [to, (to + 1) % count, (to + count - 1) % count];
        if (!still) {
          for (const [index, one] of held)
            if (!near.includes(index)) {
              gl.deleteTexture(one.texture);
              held.delete(index);
            }
          const next = near.find((index) => !held.has(index));
          if (next !== undefined) take(next, 0, width / height);
        }
        // One empty frame uncovers the real image, and nothing is drawn after it.
        if (drawn) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        drawn = false;
        return;
      }
      drawn = true;
      surface.set({
        uBefore: 0,
        uAfter: 1,
        uResolution: [canvas.width, canvas.height],
        uCoverA: before.cover,
        uCoverB: after.cover,
        uDone: done * done * (3 - 2 * done),
        uWay: look.way,
        uStrength: look.strength,
        uScale: look.scale,
        uWipe: look.transition === "wipe" ? 1 : 0,
      });
      surface.draw();
    },
    save: () => ({ from, to, age }),
    restore(saved) {
      ({ from, to, age } = saved as { from?: number; to?: number; age: number });
    },
    release() {
      for (const one of held.values()) gl.deleteTexture(one.texture);
      surface.release();
    },
  };
};
