// What the dome and the ball both draw their tiles with: the pictures, and how a tile is painted.
import type { Texture } from "three";
import type { Stage } from "../../lib/scene-3d/stage";
import type { SphereLook, SphereView } from "./styles";

/** One picture, ready to draw or on its way. */
export interface Picture {
  texture: Texture;
  /** Its width over its height. */
  aspect: number;
  loaded: boolean;
}

/**
 * Fetches a picture and keeps it no larger than `most` px on its longer side, which is all a tile
 * shows. Calls `then` once it can be drawn. One that can't be read leaves its tile plain.
 */
export const fetchPicture = async (src: string, most: number, then: (picture: Picture) => void) => {
  const { CanvasTexture, SRGBColorSpace } = await import("three");
  const image = new Image();
  if (new URL(src, location.href).origin !== location.origin) image.crossOrigin = "anonymous";
  image.decoding = "async";
  image.src = src;
  try {
    await image.decode();
    const { naturalWidth: wide, naturalHeight: tall } = image;
    const share = Math.min(1, most / Math.max(wide, tall));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(wide * share));
    canvas.height = Math.max(1, Math.round(tall * share));
    const pen = canvas.getContext("2d");
    if (!pen) return;
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    then({ texture, aspect: wide / tall, loaded: true });
  } catch {}
};

/** Paints a tile: its picture, cut to fill it, in a soft-edged rounded box. */
const paint = /* glsl */ `
uniform sampler2D uPicture;
uniform float uAspect;
uniform float uLoaded;
uniform float uRound;
uniform float uMono;
uniform vec3 uGround;
uniform vec3 uFade;
varying vec2 vAt;
varying vec2 vHalf;
varying float vShow;
varying float vAlpha;
varying float vLift;
void main() {
  float small = min(vHalf.x, vHalf.y);
  float corner = uRound * 2.0 * small;
  vec2 past = abs(vAt) * vHalf - vHalf + corner;
  float edge = length(max(past, 0.0)) + min(max(past.x, past.y), 0.0) - corner;
  float alpha = clamp(0.5 - edge / max(fwidth(edge), 1e-6), 0.0, 1.0) * vAlpha;
  if (alpha < 0.01) discard;
  float wide = vHalf.x / vHalf.y;
  vec2 cover = uAspect > wide ? vec2(wide / uAspect, 1.0) : vec2(1.0, uAspect / wide);
  vec3 ink = texture2D(uPicture, 0.5 + 0.5 * vAt * cover * (1.0 - 0.05 * vLift)).rgb;
  ink = mix(ink, vec3(dot(ink, vec3(0.2126, 0.7152, 0.0722))), uMono);
  ink = mix(uGround, ink, uLoaded);
  float show = gl_FrontFacing ? vShow : vShow * 0.3;
  // Mixed as the eye sees it, which is how the page's own fades look.
  vec3 seen = mix(sqrt(uFade), sqrt(ink), show);
  gl_FragColor = vec4(seen * seen, alpha);
  #include <colorspace_fragment>
}`;

/** The tiles' materials, one for each picture, and what they all share. */
export const createTiles = async (
  stage: Stage<SphereView>,
  vertexShader: string,
  own: Record<string, { value: unknown }>,
  /** Whether tiles can stand in front of each other. */
  deep: boolean,
) => {
  const { DataTexture, FrontSide, BackSide, ShaderMaterial } = await import("three");
  const blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  const shared = {
    ...own,
    uRound: { value: 0.3 },
    uMono: { value: 0 },
    uGround: { value: stage.colorOf("var(--muted)") },
    uFade: { value: stage.colorOf("var(--background)") },
  };
  let grey = 0;
  const held = new Map<string, Picture>();
  let released = false;
  const parts: { src: string; uniforms: Record<string, { value: unknown }> }[] = [];
  const show = (part: (typeof parts)[number]) => {
    const picture = held.get(part.src);
    if (!picture) return;
    (part.uniforms.uPicture as { value: unknown }).value = picture.texture;
    (part.uniforms.uAspect as { value: unknown }).value = picture.aspect;
  };
  return {
    shared,
    /** A material for one picture's tiles; `back` for the far side of a ball. */
    material(src: string, back = false) {
      const uniforms = {
        ...shared,
        uPicture: { value: blank as unknown },
        uAspect: { value: 1 as unknown },
        uLoaded: { value: held.has(src) ? 1 : (0 as unknown) },
      };
      const part = { src, uniforms };
      parts.push(part);
      show(part);
      return new ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader: paint,
        transparent: true,
        depthTest: deep,
        depthWrite: deep,
        side: back ? BackSide : FrontSide,
      });
    },
    /** Starts over with other pictures. */
    forget() {
      parts.length = 0;
    },
    fetch(sources: readonly string[], most: number) {
      for (const src of new Set(sources)) {
        if (held.has(src)) continue;
        fetchPicture(src, most, (picture) => {
          if (released) return picture.texture.dispose();
          held.set(src, picture);
          stage.renderer.initTexture(picture.texture);
          for (const part of parts) if (part.src === src) show(part);
          stage.wake();
        });
      }
    },
    update(look: SphereLook) {
      shared.uRound.value = look.radius / 100;
      shared.uGround.value = stage.colorOf("var(--muted)");
      shared.uFade.value = stage.colorOf(look.fade);
      grey = look.mono ? 1 : 0;
    },
    /** Fades pictures in as they arrive, and their colour in or out. */
    frame(seconds: number): boolean {
      let moves = false;
      for (const { src, uniforms } of parts) {
        const loaded = uniforms.uLoaded as { value: number };
        if (!held.has(src) || loaded.value >= 1) continue;
        loaded.value = Math.min(1, loaded.value + seconds / 0.45);
        moves = true;
      }
      const gap = grey - shared.uMono.value;
      if (gap) {
        shared.uMono.value =
          Math.abs(gap) < 0.01 ? grey : shared.uMono.value + gap * Math.min(1, seconds * 9);
        moves = true;
      }
      return moves;
    },
    release() {
      released = true;
      for (const { texture } of held.values()) texture.dispose();
      blank.dispose();
    },
  };
};

/** Eases a tile's lift under the pointer. Returns true while it has further to go. */
export const createLifts = () => {
  let lifts = new Float32Array(0);
  return {
    of: (cell: number) => lifts[cell] ?? 0,
    reset(count: number) {
      lifts = new Float32Array(count);
    },
    /** Calls `set` for each tile that moved. */
    frame(seconds: number, hot: number, set: (cell: number, lift: number) => void): boolean {
      let moves = false;
      for (let cell = 0; cell < lifts.length; cell++) {
        const [goal, now] = [cell === hot ? 1 : 0, lifts[cell] ?? 0];
        if (goal === now) continue;
        const next = now + (goal - now) * (1 - Math.exp(-seconds * 11));
        lifts[cell] = Math.abs(goal - next) < 0.01 ? goal : next;
        set(cell, lifts[cell] ?? 0);
        moves = true;
      }
      return moves;
    },
  };
};

export const easeOut = (share: number): number => 1 - (1 - Math.min(1, Math.max(0, share))) ** 3;
