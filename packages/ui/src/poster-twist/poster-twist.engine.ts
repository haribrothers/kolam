// Draws the posters as flexible sheets in one pass with WebGL2. A poster winds round its axis as it
// comes in at the foot, its far end ahead of its near end, lies flat through the middle third of
// its way and winds the other way as it leaves at the top. The column moves with a drag, a flick,
// the page's scroll, the buttons and the keys, and loops.
import {
  type BackgroundPainter,
  type BackgroundScene,
  pixelRatio,
  shaderProgram,
} from "../../lib/background/background";
import type { PosterTwistLook } from "./styles";

/** The most posters drawn at once, and the rows of each along the line it winds round. */
const most = 24;
const rows = 48;
/** Strips across each row, so the picture keeps its perspective as the row turns. */
const across = 8;

// uPost: each poster's middle in px from the box's middle, its picture and how far it is on its
// way, -1 leaving at the top to 1 coming in at the foot. uSize: a poster's size, its corners and
// the eye's distance. uWind: the most it turns, the axis, the lean and the fade.
const place = `#version 300 es
uniform vec4 uPost[${most}];
uniform vec4 uSize, uWind;
uniform vec2 uBox, uMesh;
out vec3 vAt;
out vec3 vLit;
void main() {
  int per = int(uMesh.x * uMesh.y) * 6;
  int k = gl_VertexID % per;
  vec4 p = uPost[gl_VertexID / per];
  ivec2 c = ivec2[6](ivec2(0), ivec2(1, 0), ivec2(0, 1), ivec2(1, 0), ivec2(1), ivec2(0, 1))[k % 6];
  vec2 g = (vec2((k / 6) % int(uMesh.x), (k / 6) / int(uMesh.x)) + vec2(c)) / uMesh;
  vec2 q = (g - 0.5) * uSize.xy;
  vec2 a = vec2(sin(uWind.y), cos(uWind.y));
  vec2 n = vec2(a.y, -a.x);
  // Each row turns more the nearer it is to the edge, so the far end of a poster coming
  // in turns ahead of its near end and the poster wrings like a cloth.
  // The poster at rest in the middle stays nearly flat; the turn is full just past the box's edge.
  float y = p.y + q.y;
  float still = max(uBox.y / 6.0, uSize.y * 0.4);
  float t = smoothstep(still, uBox.y * 0.5 + uSize.y * 0.1, abs(y)) * sign(y) * uWind.x;
  float u = dot(q, n);
  vec3 w = vec3(a * dot(q, a) + n * u * cos(t), u * sin(t));
  // Leaning back about its level line as the column runs fast.
  w = vec3(w.x, w.y * cos(uWind.z) - w.z * sin(uWind.z), w.y * sin(uWind.z) + w.z * cos(uWind.z));
  float eye = uSize.w / (uSize.w + w.z);
  vec2 at = (p.xy + w.xy) * eye;
  gl_Position = vec4(at.x / uBox.x * 2.0, -at.y / uBox.y * 2.0, w.z / uSize.w * 0.5, 1);
  vAt = vec3(g, p.z);
  vLit = vec3(cos(t), 1.0 - uWind.w * p.w * p.w, 0);
}`;

const paint = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uPictures;
uniform vec4 uSize;
uniform float uShading;
in vec3 vAt;
in vec3 vLit;
out vec4 o;
void main() {
  vec2 px = (vAt.xy - 0.5) * uSize.xy;
  vec2 e = abs(px) - uSize.xy * 0.5 + uSize.z;
  float d = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uSize.z;
  float a = clamp(0.5 - d / max(fwidth(d), 1e-3), 0.0, 1.0) * clamp(vLit.y, 0.0, 1.0);
  vec4 c = texture(uPictures, vAt);
  // The side that turns away is shaded; its back is dark, like the back of a print.
  float lit = mix(1.0, abs(vLit.x), uShading);
  c.rgb *= vLit.x > 0.0 ? lit : 0.16 * lit;
  // Where a row turns edge-on its picture would smear into streaks, so it goes dark as a fold.
  c.rgb *= smoothstep(0.0, 0.3, abs(vLit.x));
  o = c * a;
}`;

interface Column {
  /** How far the column has moved, in px, how fast, and where a button or a snap sends it. */
  at: number;
  speed: number;
  aim: number | undefined;
  /** A held drag: where the hand took hold and where the column was. */
  hold: { y: number; at: number; moved: number } | undefined;
  /** The poster in the middle, as last told. */
  middle: number;
  /** Moved by a scroll, it stays where the scroll left it rather than settling on a poster. */
  loose: boolean;
}

/** Draws the posters, or nothing without WebGL2. */
export const createPosterTwist = (
  canvas: HTMLCanvasElement,
): BackgroundPainter<PosterTwistLook> | undefined => {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
  const root = canvas.closest<HTMLElement>("[data-slot=poster-twist]");
  const program = gl && shaderProgram(gl, paint, place);
  if (!gl || !program || !root) return undefined;
  const texture = gl.createTexture();
  let key = "";
  const column: Column = {
    at: 0,
    speed: 0,
    aim: undefined,
    hold: undefined,
    middle: 0,
    loose: false,
  };
  const pitch = (look: PosterTwistLook) => look.height + look.gap;
  const tell = (name: string, detail: number) =>
    root.dispatchEvent(new CustomEvent(name, { detail }));

  /** Every poster's picture, cut to its shape, in one stack of textures. */
  const pictures = (look: PosterTwistLook, wide: number) => {
    const images = [...root.querySelectorAll<HTMLImageElement>("[data-poster] img")];
    const now = JSON.stringify([images.map((one) => one.currentSrc), wide, look.height]);
    if (now === key) return true;
    if (images.some((one) => !one.complete || one.naturalWidth === 0)) return false;
    const w = Math.min(1024, Math.round(wide * pixelRatio()));
    const high = Math.round((w * look.height) / wide) || 1;
    const sheet = new OffscreenCanvas(w, high).getContext("2d");
    if (!sheet) return false;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      gl.RGBA,
      w,
      high,
      images.length,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [layer, image] of images.entries()) {
      const fit = Math.max(w / image.naturalWidth, high / image.naturalHeight);
      const [sw, sh] = [w / fit, high / fit];
      sheet.drawImage(
        image,
        (image.naturalWidth - sw) / 2,
        (image.naturalHeight - sh) / 2,
        sw,
        sh,
        0,
        0,
        w,
        high,
      );
      try {
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          layer,
          w,
          high,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sheet.canvas,
        );
      } catch {
        // An image from a site that keeps its pixels: the flat posters stay.
        return false;
      }
    }
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    key = now;
    return true;
  };

  // Where the box was on screen: when the page, or any box round it, scrolls, the box moves.
  let top = root.getBoundingClientRect().top;

  return {
    ownQuiet: true,
    colors: () => [],
    advance(seconds, { settings: look, pointer }) {
      const step = pitch(look);
      // The page's scroll moves the column with it. A jump bigger than the screen came while it
      // was off screen, and doesn't count.
      const now = root.getBoundingClientRect().top;
      const scroll = top - now;
      if (scroll !== 0 && Math.abs(scroll) < window.innerHeight && look.pageScroll > 0) {
        column.at += scroll * look.pageScroll;
        [column.aim, column.loose] = [undefined, true];
      }
      top = now;
      const hold = column.hold;
      if (hold) {
        // The column glides after the hand.
        const pulled = hold.y - pointer.y;
        hold.moved = Math.max(hold.moved, Math.abs(pulled));
        const to = hold.at + (look.drag ? pulled : 0);
        const next = column.at + (to - column.at) * (1 - Math.exp(-seconds * 20));
        if (seconds > 0) column.speed = (next - column.at) / seconds;
        column.at = next;
        return;
      }
      if (column.aim !== undefined) {
        // A spring that comes to rest without going past.
        const pull = column.aim - column.at;
        column.speed += (pull * 90 - column.speed * 19) * seconds;
        if (Math.abs(pull) < 0.5 && Math.abs(column.speed) < 5)
          [column.at, column.aim, column.speed] = [column.aim, undefined, 0];
      } else {
        column.speed *= Math.exp(-seconds / (0.15 + look.glide * 1.1));
        // Slow enough, it settles on the nearest poster.
        if (Math.abs(column.speed) < 90 && !look.speed && !column.loose)
          column.aim = Math.round(column.at / step) * step;
        if (look.speed && !look.paused) column.at += look.speed * 40 * seconds;
      }
      column.at += column.speed * seconds;
      const middle = ((Math.round(column.at / step) % look.count) + look.count) % look.count;
      if (middle !== column.middle) {
        column.middle = middle;
        tell("poster-middle", middle);
      }
    },
    press(_x, y) {
      column.hold = { y, at: column.at, moved: 0 };
      column.loose = false;
      column.aim = undefined;
      return true;
    },
    letGo({ settings: look }) {
      const hold = column.hold;
      column.hold = undefined;
      // A press that hardly moved picks the poster in the middle.
      if (hold && hold.moved < 6) {
        column.aim = Math.round(column.at / pitch(look)) * pitch(look);
        tell("poster-select", column.middle);
      }
    },
    act(name, { settings: look }) {
      const step = pitch(look);
      column.loose = false;
      const from = column.aim ?? Math.round(column.at / step) * step;
      column.aim = from + (name === "next" ? step : -step);
    },
    draw(scene: BackgroundScene<PosterTwistLook>) {
      const { settings: look, width, height, still } = scene;
      // On a narrow screen the posters take the whole width.
      const wide = width < 640 ? width : Math.min(look.width, width);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      root.toggleAttribute("data-drawn", !still && pictures(look, wide));
      if (!root.hasAttribute("data-drawn")) return;
      const step = pitch(look);
      const columns = width < 640 ? 1 : Math.round(look.columns);
      const span = wide + look.columnGap;
      const reach = height / 2 + look.height / 2;
      const posts: number[] = [];
      for (let c = 0; c < columns; c++) {
        const way = look.alternate && c % 2 ? -1 : 1;
        // Each column starts further along the list, and is half a poster out from the last.
        const at = (still ? 0 : column.at) * way + c * step * 0.5;
        for (let k = Math.floor((at - reach) / step); k <= Math.ceil((at + reach) / step); k++) {
          const y = k * step - at;
          if (posts.length < most * 4 && Math.abs(y) < reach)
            posts.push(
              (c - (columns - 1) / 2) * span,
              y,
              (((k + c * 2) % look.count) + look.count) % look.count,
              y / reach,
            );
        }
      }
      const mesh =
        look.axis === "upright"
          ? [across, rows]
          : look.axis === "level"
            ? [rows, across]
            : [rows / 2, rows / 2];
      program.set({
        uPost: posts,
        uSize: [wide, look.height, Math.min(look.radius, wide / 2), look.perspective],
        uWind: [
          (look.twist * look.turn * Math.PI) / 180,
          { upright: 0, level: Math.PI / 2, slanted: Math.PI / 4 }[look.axis],
          look.lean * Math.max(-0.5, Math.min(0.5, column.speed / 4000)),
          look.fade,
        ],
        uBox: [width, height],
        uMesh: mesh,
        uPictures: 0,
        uShading: look.shading,
      });
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.drawArrays(gl.TRIANGLES, 0, (posts.length / 4) * (mesh[0] ?? 1) * (mesh[1] ?? 1) * 6);
    },
    save: () => ({ at: column.at, speed: column.speed }),
    restore(saved) {
      Object.assign(column, saved);
    },
    release() {
      root.removeAttribute("data-drawn");
      gl.deleteTexture(texture);
      program.release();
    },
  };
};
