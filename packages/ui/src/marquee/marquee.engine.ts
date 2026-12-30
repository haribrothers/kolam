// Draws the marquee's images as one flexible row with WebGL2: straight through the middle, and
// flexing at both ends as if it passed under the edge of a thick lens, where its colours part. The
// real images stay in the page under the drawing and say where each one is.

/** How the ends flex. */
export interface BendLook {
  /** How far the ends flex, 0 to 1. */
  bend: number;
  bendShape: "twist" | "rise" | "fall";
  /** How far in from each end the row flexes, as a share of its width. */
  bendReach: number;
  /** How far the colours part where it flexes, 0 to 1. */
  fringe: number;
  /** The room the drawing has above the row, and the same below, as a share of its height. */
  room: number;
}

/** Pieces along an image, so it bends smoothly. */
const pieces = 40;

// uAt: the image's left and top edge, its width and its height, in px of the row. uRow: the row's
// width and height and the room above it. uEnds: which way each end goes, its reach and how far.
const place = `#version 300 es
uniform vec4 uAt;
uniform vec3 uRow;
uniform vec4 uEnds;
out vec2 vAt;
out float vEnd;
void main() {
  vec2 g = vec2(float(gl_VertexID / 2) / ${pieces}.0, float(gl_VertexID % 2));
  vec2 p = uAt.xy + g * uAt.zw;
  float u = p.x / uRow.x;
  vec2 e = clamp(1.0 - vec2(u, 1.0 - u) / uEnds.z, 0.0, 1.6);
  e *= e;
  float end = e.x + e.y;
  float mid = uRow.y * 0.5;
  // The end grows as it flexes, as things do under a thick lens.
  float y = mid + (p.y - mid) * (1.0 + end * uEnds.w * 0.8) + dot(e, uEnds.xy) * uEnds.w * uRow.y * 0.55;
  float high = uRow.y + uRow.z * 2.0;
  gl_Position = vec4(u * 2.0 - 1.0, 1.0 - (y + uRow.z) / high * 2.0, 0, 1);
  vAt = g;
  vEnd = end;
}`;

const paint = `#version 300 es
precision highp float;
uniform sampler2D uPicture;
uniform vec4 uAt;
uniform vec2 uLook;
in vec2 vAt;
in float vEnd;
out vec4 o;
float inside(vec2 g) {
  vec2 px = (g - 0.5) * uAt.zw;
  vec2 e = abs(px) - uAt.zw * 0.5 + uLook.x;
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uLook.x;
  return clamp(0.5 - d / max(fwidth(d), 1e-3), 0.0, 1.0);
}
void main() {
  float by = min(vEnd, 1.5) * uLook.y * 0.045;
  vec2 part = vec2(by * uAt.w / uAt.z, by);
  vec4 r = texture(uPicture, vAt - part);
  vec4 g = texture(uPicture, vAt);
  vec4 b = texture(uPicture, vAt + part);
  o = vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0) * inside(vAt);
}`;

interface Picture {
  texture: WebGLTexture;
  key: string;
}

/** The image an item shows: the item itself, or the only thing in it, such as a linked image. */
function imageOf(item: Element): HTMLImageElement | undefined {
  if (item instanceof HTMLImageElement) return item;
  const image = item.querySelector("img");
  return image && !item.textContent?.trim() && item.querySelectorAll("img, svg, video").length === 1
    ? image
    : undefined;
}

/** Whether every item is an image, so the row can be drawn. */
const canBend = (track: Element | null) =>
  Boolean(track?.children.length) && [...(track?.children ?? [])].every(imageOf);

/**
 * Draws the row on the canvas until it is stopped, and tells whether it is drawn. It isn't without
 * WebGL2, with an item that is no image, or with images whose pixels another site keeps to itself.
 */
export function drawBend(
  canvas: HTMLCanvasElement,
  strip: HTMLElement,
  look: () => BendLook & { running: boolean },
  tell: (drawn: boolean) => void,
): { wake: () => void; stop: () => void } {
  const nothing = { wake() {}, stop() {} };
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
  const program = gl?.createProgram();
  if (!gl || !program) {
    return nothing;
  }
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, place],
    [gl.FRAGMENT_SHADER, paint],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return nothing;
  }
  gl.useProgram(program);
  const [at, row, ends, finish] = ["uAt", "uRow", "uEnds", "uLook"].map((name) =>
    gl.getUniformLocation(program, name),
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const pictures = new Map<string, Picture>();
  let frame = 0;
  let over = false;
  let shown = false;
  let seen = "";

  /** An image as it is cut on the page, ready to draw; undefined until it has loaded. */
  const pictureOf = (image: HTMLImageElement, width: number, height: number, ratio: number) => {
    if (!image.complete || !image.naturalWidth) return undefined;
    const wide = Math.max(1, Math.min(2048, Math.round(width * ratio)));
    const high = Math.max(1, Math.round((wide * height) / width));
    const fit = getComputedStyle(image).objectFit;
    const key = [image.currentSrc, wide, high, fit].join(" ");
    const known = pictures.get(key);
    if (known) return known;
    const sheet = document.createElement("canvas");
    [sheet.width, sheet.height] = [wide, high];
    const pen = sheet.getContext("2d");
    const texture = gl.createTexture();
    if (!pen || !texture) return undefined;
    pen.imageSmoothingQuality = "high";
    const scales = [wide / image.naturalWidth, high / image.naturalHeight];
    const scale = fit === "cover" ? Math.max(...scales) : Math.min(...scales);
    const [w, h] =
      fit === "cover" || fit === "contain" || fit === "scale-down"
        ? [image.naturalWidth * scale, image.naturalHeight * scale]
        : [wide, high];
    pen.drawImage(image, (wide - w) / 2, (high - h) / 2, w, h);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const picture = { texture, key };
    pictures.set(key, picture);
    return picture;
  };

  const show = (now: boolean) => {
    if (now !== shown) tell(now);
    shown = now;
  };
  const draw = () => {
    if (!canBend(strip.firstElementChild)) {
      seen = "";
      show(false);
      return;
    }
    const { bend, bendShape, bendReach, fringe, room: share } = look();
    const box = strip.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const room = box.height * share;
    const images = [...strip.children].flatMap((track) =>
      [...track.children].flatMap((item) => imageOf(item) ?? []),
    );
    const boxes = images.map((image) => image.getBoundingClientRect());
    // Nothing moved, loaded or changed: what is drawn still holds.
    const now = JSON.stringify([
      box.width,
      box.height,
      ratio,
      bend,
      bendShape,
      bendReach,
      fringe,
      boxes[0] && boxes[0].left - box.left,
      images.map((image) => image.complete && image.currentSrc),
    ]);
    if (now === seen) return;
    seen = now;
    const [wide, high] = [
      Math.round(box.width * ratio),
      Math.round((box.height + room * 2) * ratio),
    ];
    if (canvas.width !== wide || canvas.height !== high) {
      [canvas.width, canvas.height] = [wide, high];
    }
    gl.viewport(0, 0, wide, high);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(row ?? null, box.width, box.height, room);
    const [left, right] = { twist: [1, -1], rise: [-1, -1], fall: [1, 1] }[bendShape] as [
      number,
      number,
    ];
    gl.uniform4f(ends ?? null, left, right, bendReach, bend);
    for (const [index, image] of images.entries()) {
      const one = boxes[index] as DOMRect;
      if (one.width === 0 || one.right < box.left || one.left > box.right) continue;
      const picture = pictureOf(image, one.width, one.height, ratio);
      if (!picture) continue;
      const corner = Number.parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0;
      gl.bindTexture(gl.TEXTURE_2D, picture.texture);
      gl.uniform4f(at ?? null, one.left - box.left, one.top - box.top, one.width, one.height);
      gl.uniform2f(finish ?? null, Math.min(corner, one.width / 2, one.height / 2), fringe);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (pieces + 1) * 2);
    }
    show(true);
  };
  const step = () => {
    frame = 0;
    if (over) return;
    try {
      draw();
    } catch {
      // An image from a site that keeps its pixels: the flat row stays.
      stop();
      show(false);
      return;
    }
    if (look().running) frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (!over && !frame) frame = requestAnimationFrame(step);
  };
  const lost = (event: Event) => {
    event.preventDefault();
    stop();
    show(false);
  };
  const size = typeof ResizeObserver === "function" ? new ResizeObserver(wake) : undefined;
  const stop = () => {
    over = true;
    cancelAnimationFrame(frame);
    size?.disconnect();
    strip.removeEventListener("load", wake, true);
    canvas.removeEventListener("webglcontextlost", lost);
    for (const { texture } of pictures.values()) gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
  size?.observe(strip);
  strip.addEventListener("load", wake, true);
  canvas.addEventListener("webglcontextlost", lost);
  wake();
  return { wake, stop };
}
